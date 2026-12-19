'use strict'

const fs = require('node:fs/promises')
const { constants } = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const crypto = require('node:crypto')
const { normalizeBase, VibbitError } = require('./client')
const windowsAuth = require('./windows-auth')

const configError = () => new VibbitError('configuration', 'Credential storage must be a private, owned directory and regular file. Use host credential settings if private file storage is unavailable.')
const windowsFormat = 'windows-dpapi-v1'
function validKey(key) {
  return typeof key === 'string' && /^[\x21-\x7e]{1,4096}$/.test(key)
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
module.exports = { storageDirectory, validKey, privateDirectory, readPrivate, writePrivate }
