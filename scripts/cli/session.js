'use strict'

const { randomUUID } = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')
const {
  privateDirectory,
  readPrivate,
  writePrivate,
  storageDirectory,
  validKey,
} = require('../lib/auth-store')
const { VibbitError } = require('../lib/client')
const { requestTokens } = require('./oauth')

const loginRequired = () =>
  new VibbitError('authentication_required', 'Run auth login to authorize Vibbit.')
const lockTimeout = 30000

// Another process may have replaced a stale file while we were checking its PID.
async function unlinkLock(lock, owner) {
  try {
    const current = await fs.lstat(lock)
    if (current.dev === owner.dev && current.ino === owner.ino) await fs.unlink(lock)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

async function clearAbandonedLock(lock) {
  const owner = await fs.lstat(lock)
  if (!owner.isFile() || owner.nlink !== 1 || owner.size > 10)
    throw new VibbitError('configuration', 'Invalid local session lock.')
  const pid = await fs.readFile(lock, 'utf8')
  if (!pid) {
    // An exclusive create can be visible just before the PID is written.
    if (Date.now() - owner.mtimeMs < lockTimeout) return
  } else {
    if (!/^[1-9]\d*$/.test(pid)) return
    try {
      process.kill(Number(pid), 0)
      return
    } catch (error) {
      if (error.code !== 'ESRCH') return
    }
  }
  await unlinkLock(lock, owner)
}

// Hold the lock only while refreshing or committing a change, never while waiting for the browser.
async function withLock(dir, host, action) {
  await privateDirectory(dir, true)
  // WorkBuddy can leave a legacy <host>.lock directory behind when rmdir fails.
  const lock = path.join(dir, host + '.session.lock')
  const deadline = Date.now() + lockTimeout
  let handle
  while (!handle) {
    try {
      handle = await fs.open(lock, 'wx', 0o600)
      break
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
    if (Date.now() >= deadline)
      throw new VibbitError('busy', 'Another process is updating the session. Try again later.')
    try {
      await clearAbandonedLock(lock)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    await delay(80)
  }
  try {
    await handle.writeFile(String(process.pid))
    return await action()
  } finally {
    const owner = await handle.stat()
    await handle.close()
    await unlinkLock(lock, owner)
  }
}

function sessionFor(config, { bindAudio = false } = {}) {
  // OAuth is shared across tasks. Only the API Key flow uses the host's VIBBIT_CONFIG_DIR.
  const dir = path.join(storageDirectory({}), 'oauth', config.environment)
  const env = { VIBBIT_CONFIG_DIR: dir }
  const file = config.host + '.json'
  const loginIdFile = config.host + '.login.json'
  const locked = action => withLock(dir, config.host, action)
  const remove = () => fs.rm(path.join(dir, file), { force: true })

  async function read() {
    const row = await readPrivate(file, env)
    if (!row) return undefined
    if (
      row.issuer !== config.issuer ||
      row.client_id !== config.clientId ||
      !validKey(row.access_token) ||
      !validKey(row.refresh_token) ||
      !Number.isFinite(row.expires_at) ||
      !Number.isFinite(row.refresh_expires_at)
    ) {
      throw new VibbitError('configuration', 'Invalid local authorization record. Run auth login again.')
    }
    return row.refresh_expires_at > Date.now() ? row : undefined
  }

  // A newer login supersedes older browser windows even if the user cancels it.
  // Only the latest attempt ID is kept, separate from the last successful login.
  async function beginLogin() {
    const id = randomUUID()
    await locked(() => writePrivate(loginIdFile, id, env))
    return grant =>
      locked(async () => {
        if ((await readPrivate(loginIdFile, env)) !== id) {
          throw new VibbitError('cancelled', 'A newer sign-in or sign-out cancelled this attempt.')
        }
        const tokens = await requestTokens(config, grant)
        // Audio selection snapshots are bound to this login, even after token rotation.
        if (config.host === 'standard') tokens.binding_id = randomUUID()
        await writePrivate(file, tokens, env)
      })
  }

  let bindingId
  function checkLogin(row) {
    if (!row || (bindingId && bindingId !== row.binding_id)) throw loginRequired()
    bindingId = row.binding_id
  }
  async function accessToken(rejectedToken) {
    const usable = row => row.access_token !== rejectedToken && row.expires_at > Date.now() + 30000
    const current = await read()
    checkLogin(current)
    if (usable(current) && (!bindAudio || bindingId)) return current.access_token
    return locked(async () => {
      // A second Skill may already have rotated the refresh token or logged out.
      const latest = await read()
      checkLogin(latest)
      // Older WorkBuddy Skills share the login but have no audio snapshot ID.
      // Upgrade under the refresh lock, without rotating tokens or changing accounts.
      if (bindAudio && !bindingId) {
        latest.binding_id = randomUUID()
        await writePrivate(file, latest, env)
        bindingId = latest.binding_id
      }
      if (usable(latest)) return latest.access_token
      let updated
      try {
        updated = await requestTokens(config, {
          grant_type: 'refresh_token',
          refresh_token: latest.refresh_token,
        })
      } catch (error) {
        if (error.kind !== 'invalid_grant') throw error
        await remove()
        throw loginRequired()
      }
      if (latest.binding_id) updated.binding_id = latest.binding_id
      await writePrivate(file, updated, env)
      return updated.access_token
    })
  }

  return {
    accessToken,
    bindingId: () => bindingId,
    loggedIn: async () => Boolean(await read()),
    beginLogin,
    logout: rejectedToken =>
      locked(async () => {
        // Only an explicit logout cancels a login still waiting for its browser callback.
        if (!rejectedToken) await fs.rm(path.join(dir, loginIdFile), { force: true })
        // A late 401 must not clear a login committed by another process.
        if (!rejectedToken || (await read())?.access_token === rejectedToken) await remove()
      }),
  }
}

module.exports = { sessionFor }
