'use strict'

const fs = require('node:fs/promises')
const { constants } = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const crypto = require('node:crypto')
const { normalizeBase, VibbitError } = require('./client')
const { getProfile, profileForBase, regionFromSite } = require('./account-profile')
const windowsAuth = require('./windows-auth')

const configError = () => new VibbitError('configuration', 'Credential storage must be a private, owned directory and regular file. Use host credential settings if private file storage is unavailable.')
const windowsFormat = 'windows-dpapi-v1'
function validKey(key) {
  return typeof key === 'string' && /^[\x21-\x7e]{1,4096}$/.test(key)
}
function environmentKey(env = process.env) {
  // Redaction also calls this helper before the CLI error handler is active.
  if (env.VIBBIT_REGION && env.VIBBIT_REGION !== 'global') return ''
  if (env.VIBBIT_BASE_URL) {
    try { normalizeBase(env.VIBBIT_BASE_URL) } catch { return '' }
  }
  const scoped = env.VIBBIT_REGION === 'global' || !!env.VIBBIT_BASE_URL
  const legacy = scoped && (env.VIBBIT_API_KEY || env.VIBBIT_OPENAPI_KEY)
  return (env.VIBBIT_GLOBAL_API_KEY || legacy || '').trim()
}
function storageDirectory(env = process.env) {
  if (env.VIBBIT_CONFIG_DIR && !path.isAbsolute(env.VIBBIT_CONFIG_DIR)) throw configError()
  return env.VIBBIT_CONFIG_DIR || path.join(os.homedir(), '.vibbit', 'credentials')
}
function checkPrivate(stat, directory = false) {
  if ((process.platform !== 'win32' && (stat.uid !== process.getuid?.() || (stat.mode & 0o077) !== 0)) ||
    (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1 || stat.size > 16384)) throw configError()
}
async function privateDirectory(dir, create) {
  if (create) await fs.mkdir(dir, { recursive: true, mode: 0o700 })
  checkPrivate(await fs.lstat(dir), true)
}
async function readPrivate(name, env) {
  const dir = storageDirectory(env)
  const file = path.join(dir, name)
  let handle
  try {
    await privateDirectory(dir, false)
    if (process.platform === 'win32') checkPrivate(await fs.lstat(file))
    handle = await fs.open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    checkPrivate(await handle.stat())
    const data = JSON.parse(await handle.readFile('utf8'))
    if (process.platform !== 'win32') return data
    if (data?.format !== windowsFormat || typeof data.encrypted !== 'string') throw configError()
    return JSON.parse(await windowsAuth.unprotect(data.encrypted))
  } catch (error) {
    if (error.code === 'ENOENT') return undefined
    throw configError()
  } finally { await handle?.close() }
}
async function writePrivate(name, data, env) {
  const dir = storageDirectory(env), file = path.join(dir, name)
  let temporary
  try {
    await privateDirectory(dir, true)
    try { checkPrivate(await fs.lstat(file)) } catch (error) { if (error.code !== 'ENOENT') throw error }
    let contents = JSON.stringify(data)
    if (process.platform === 'win32') {
      contents = JSON.stringify({ format: windowsFormat, encrypted: await windowsAuth.protect(contents) })
    }
    temporary = path.join(dir, crypto.randomUUID() + '.tmp')
    const handle = await fs.open(temporary, 'wx', 0o600)
    try {
      await handle.writeFile(contents + '\n')
      await handle.sync()
    } finally { await handle.close() }
    await fs.rename(temporary, file)
  } catch { throw configError() }
  finally { if (temporary) await fs.rm(temporary, { force: true }).catch(() => {}) }
}
async function saveSelection(region) {
  getProfile(region)
  return { region, selected: true }
}
async function readStored({ env = process.env, base = normalizeBase() } = {}) {
  // Saved credentials are never forwarded to a custom base or another region.
  const profile = profileForBase(base)
  if (!profile) return undefined
  const data = await readPrivate(profile.region + '.json', env)
  if (!data) return undefined
  if (data.version !== 1 || data.base !== base || !validKey(data.key)) throw configError()
  return { key: data.key, base, source: 'private_file' }
}
async function resolveAccount({ env = process.env, region, site, account } = {}) {
  if (region) getProfile(region)
  if (env.VIBBIT_REGION) getProfile(env.VIBBIT_REGION)
  if (env.VIBBIT_BASE_URL) normalizeBase(env.VIBBIT_BASE_URL)
  if (site) regionFromSite(site)
  const base = getProfile('global').apiBase
  if (account && (account.region !== 'global' || account.base !== base)) {
    throw new VibbitError('configuration', 'International account required')
  }
  return { base, region: 'global', selection_source: 'international_plugin' }
}
async function resolveCredential(options = {}) {
  const { env = process.env } = options
  const { base } = await resolveAccount(options)
  const key = environmentKey(env)
  if (key) {
    if (!validKey(key)) throw new VibbitError('configuration', 'The configured API key has an invalid format')
    return { base, key, source: 'environment' }
  }
  return await readStored({ env, base }) || { base, source: 'missing' }
}
async function saveCredential(key, { env = process.env, region } = {}) {
  key = typeof key === 'string' ? key.trim() : key
  if (!validKey(key)) throw new VibbitError('input', 'Invalid API key format')
  const account = await resolveAccount({ env, region })
  const profile = getProfile(account.region)
  await writePrivate(profile.region + '.json', { version: 1, base: profile.apiBase, key }, env)
  return { saved: true, source: 'private_file', base: profile.apiBase }
}
async function clearCredential({ env = process.env, region, account } = {}) {
  const selected = await resolveAccount({ env, region, account })
  getProfile(selected.region)
  const dir = storageDirectory(env)
  try {
    await privateDirectory(dir, false)
    const file = path.join(dir, selected.region + '.json')
    checkPrivate(await fs.lstat(file))
    await fs.unlink(file)
  } catch (error) { if (error.code !== 'ENOENT') throw configError() }
  return { ok: true, cleared: 'private_file', region: selected.region, environment_still_configured: !!environmentKey(env), server_key_revoked: false }
}

module.exports = {
  resolveAccount, resolveCredential, readStored, saveCredential, saveSelection, clearCredential,
  environmentKey, storageDirectory, validKey, privateDirectory, readPrivate, writePrivate,
}
