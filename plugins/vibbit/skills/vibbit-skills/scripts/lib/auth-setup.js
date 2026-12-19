'use strict'

const http = require('node:http')
const crypto = require('node:crypto')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const { createClient, VibbitError } = require('./client')
const { resolveAccount, resolveCredential, saveSelection, clearCredential, saveCredential, environmentKey, validKey } = require('./auth-store')
const { setupPage } = require('./auth-page')
const { getProfile, pageProfile, profileForBase } = require('./account-profile')
const windowsAuth = require('./windows-auth')
const actions = require('./account-actions')

function localSetupSupported() {
  return process.platform !== 'win32' || windowsAuth.available()
}

async function requestBody(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 8192) throw new Error('limit')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function startSetup({ env = process.env, timeoutMs = 600000, region, site, lang = 'en', account,
  verify = (key, profile) => createClient({ base: profile.apiBase, key }).request('GET', '/health'),
  save = (key, profile) => saveCredential(key, { env, region: profile.region }),
} = {}) {
  if (environmentKey(env)) throw new VibbitError('configuration', 'An environment key already takes precedence. Use auth_status --check and update it through the host credential settings; a local file will not override it.')
  account ||= await resolveAccount({ env, region, site })
  if (account.region === 'custom') throw new VibbitError('configuration', 'Local setup supports the official cn and global sites. Use host credential settings for a custom API environment.')
  if (!localSetupSupported()) throw new VibbitError('configuration', 'Windows PowerShell is unavailable for local encrypted credential setup. Use the actual host credential settings.')
  const profile = pageProfile(account.region, lang)
  if (env.VIBBIT_REGION && env.VIBBIT_REGION !== profile.region) throw new VibbitError('configuration', 'Update the host VIBBIT_REGION before saving a different active site')
  const regionLocked = !!(env.VIBBIT_BASE_URL || env.VIBBIT_REGION)
  const prefix = '/' + crypto.randomBytes(32).toString('base64url') + '/'
  const nonce = crypto.randomBytes(24).toString('base64url')
  const html = setupPage(nonce, profile, regionLocked)
  let origin, timer, finished = false, busy = false, complete
  const done = new Promise(resolve => { complete = resolve })
  const finish = result => {
    if (finished) return
    finished = true
    clearTimeout(timer)
    server.close()
    server.closeIdleConnections?.()
    complete(result)
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Connection', 'close')
    res.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`)
    const send = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
    const reject = () => { req.resume(); send(403, { ok: false, reason: 'expired' }) }
    if (finished || req.headers.host !== new URL(origin).host || !req.url.startsWith(prefix)) return reject()
    if (req.method === 'GET' && req.url === prefix) {
      if (req.headers['sec-fetch-dest'] === 'iframe') return reject()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); return
    }
    if (req.method !== 'POST' || req.headers.origin !== origin ||
      req.headers['content-type'] !== 'application/json' ||
      ![undefined, 'same-origin'].includes(req.headers['sec-fetch-site']) ||
      ![prefix + 'verify', prefix + 'cancel'].includes(req.url)) return reject()
    if (busy) { req.resume(); return send(409, { ok: false, reason: 'pending' }) }
    if (req.url === prefix + 'cancel') {
      req.resume(); send(200, { ok: true }); finish({ ok: false, cancelled: true }); return
    }
    busy = true
    let key
    try {
      if (Number(req.headers['content-length']) > 8192) { req.resume(); send(413, { ok: false, reason: 'invalid' }); return }
      const input = await requestBody(req)
      key = typeof input.key === 'string' ? input.key.trim() : ''
      if (!validKey(key) || Object.keys(input).some(field => !['key', 'region'].includes(field)) ||
        (input.region !== undefined && !['cn', 'global'].includes(input.region)) ||
        (regionLocked && input.region !== undefined && input.region !== profile.region)) { send(400, { ok: false, reason: 'invalid' }); return }
      const selected = getProfile(input.region || profile.region)
      try { await verify(key, selected) } catch (error) {
        const reason = error.http_status === 403 || error.code === 403 ? 'forbidden'
          : error.kind === 'authentication' ? 'authentication' : 'transport'
        send(400, { ok: false, reason }); return
      }
      if (finished) { send(410, { ok: false, reason: 'expired' }); return }
      // After verification, commit locally before reporting success. No key or API payload is echoed.
      clearTimeout(timer)
      try { await save(key, selected) } catch {
        send(500, { ok: false, reason: 'saveFailed' }); finish({ ok: false, saved: false }); return
      }
      send(200, { ok: true })
      finish({ ok: true, configured: true, verified: true, source: 'private_file', region: selected.region, base: selected.apiBase })
    } catch { if (!res.writableEnded) send(400, { ok: false, reason: 'invalid' }) }
    finally { key = undefined; busy = false }
  })
  server.requestTimeout = 15000
  server.headersTimeout = 10000
  server.setTimeout(45000, socket => socket.destroy())
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  origin = 'http://127.0.0.1:' + server.address().port
  timer = setTimeout(() => {
    finish({ ok: false, expired: true, next: 'Open a new local setup page or use host credential settings.' })
    server.closeAllConnections?.()
  }, timeoutMs)
  return { url: origin + prefix, region: profile.region, done, close: () => finish({ ok: false, cancelled: true }) }
}

async function openBrowser(url) {
  const program = process.platform === 'darwin' ? 'open' : 'xdg-open'
  try {
    if (process.platform === 'win32') await windowsAuth.openSetupPage(url)
    else await promisify(execFile)(program, [url], { timeout: 5000 })
    return true
  } catch { return false }
}

// API-key distributions keep their own account setup, separate from the standalone CLI.
function accountLinks(base) {
  const result = actions.accountLinks(base)
  const profile = profileForBase(base)
  if (profile) result.links.api_keys = profile.webBase + '/api-keys'
  return result
}

function recoveryAction(value, base) {
  const action = actions.recoveryAction(value, base)
  if (action?.kind !== 'authentication') return action
  const { links } = accountLinks(base)
  return {
    ...action, ...(links.api_keys ? { url: links.api_keys } : {}),
    next: 'Reuse verified credentials for the selected site. Carry any Vibbit API Keys URL from the original install message as --site into auth_status and auth_setup. If credentials are missing, open the actual host credential settings or auth_setup --open on an accessible local computer. Use the returned setup_url if automatic opening fails. Never request a key in chat. Verify and continue the saved task.',
  }
}

const environment = {
  env: ['VIBBIT_API_KEY (or VIBBIT_OPENAPI_KEY), takes precedence over the selected site private credential file', 'VIBBIT_REGION (cn or global; independent of conversation language)', 'VIBBIT_BASE_URL (explicit host API override; must match an explicit region)', 'VIBBIT_CONFIG_DIR (optional absolute private credential directory; outside the project and Skill)', 'VIBBIT_STATE_DIR (default .vibbit/tasks in current working directory)'],
  account_selection: 'Explicit --region / VIBBIT_REGION or host base, then saved site (including one legacy regional key), then --site website hint, then global. Both sites have independent accounts, keys, credits, products and assets. Never retry a key at another site.',
}
const utilities = {
  auth_status: '[--check] (credential source and region; --check performs one authenticated health request)',
  auth_setup: '[--open] [--region cn|global | --site OFFICIAL_WEB_URL] [--lang en|zh-CN] [--timeout-seconds 600] (local browser form; verifies the selected site before saving; no key argument)',
  account_select: '--region cn|global (verifies the saved key for that site, then remembers it as the active account)',
  auth_clear: '[--region cn|global] (removes only the selected site private credential file; does not revoke the server key or change environment variables)',
  account_links: '(offline key, avatar creation/list, pricing/credit packs, and billing management links for the selected regional API)',
}
const flags = {
  auth_status: ['check'], auth_setup: ['open', 'timeout-seconds', 'lang'], auth_clear: [], account_links: [], account_select: [],
}

async function credential(account, context) {
  const resolved = await resolveCredential({ account })
  context.key = resolved.key
  return resolved
}

async function clientFor(account, options, context = {}) {
  const resolved = await credential(account, context)
  if (!resolved.key) throw new VibbitError('authentication_required', 'No credential is available in this execution environment. Use host credential settings, or auth_setup --open on an accessible local computer.')
  return createClient({ ...resolved, ...options })
}

async function handle(command, flags, account, clientFor, context, seconds) {
  const base = account.base
  if (command === 'account_links') return { ok: true, base, selection_source: account.selection_source, ...accountLinks(base) }
  if (command === 'auth_clear') return clearCredential({ account })
  if (command === 'account_select') {
    if (!flags.region) throw new VibbitError('input', 'account_select requires --region cn or --region global')
    if (process.env.VIBBIT_REGION && process.env.VIBBIT_REGION !== account.region) throw new VibbitError('configuration', 'Update the host VIBBIT_REGION before saving a different active site')
    await (await clientFor()).request('GET', '/health')
    await saveSelection(account.region)
    return { ok: true, verified: true, base, ...accountLinks(base), selected: true }
  }
  if (command === 'auth_status') {
    const resolved = await credential(account, context)
    const output = { ok: true, configured: !!resolved.key, source: resolved.source, selection_source: account.selection_source, base, ...accountLinks(base), verified: false, local_setup_supported: localSetupSupported() && !accountLinks(base).account_environment_check_required }
    if (!resolved.key) output.account_action = recoveryAction({ kind: 'authentication_required' }, base)
    if (flags.check && resolved.key) {
      await createClient(resolved).request('GET', '/health')
      output.verified = true
    }
    return output
  }
  if (command === 'auth_setup') {
    const setup = await startSetup({ account, lang: flags.lang, timeoutMs: seconds(flags['timeout-seconds'], 600, 30, 1800) })
    const stop = () => setup.close()
    process.once('SIGINT', stop); process.once('SIGTERM', stop)
    try {
      process.stderr.write(JSON.stringify({ phase: 'AWAITING_USER_KEY', setup_url: setup.url, local_browser_required: true, region: accountLinks(base).region }) + '\n')
      if (flags.open) process.stderr.write(JSON.stringify({ browser_opened: await openBrowser(setup.url) }) + '\n')
      return await setup.done
    } finally { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop) }
  }
}

module.exports = {
  startSetup, openBrowser, localSetupSupported, resolveAccount, recoveryAction,
  utilities, flags, environment, clientFor, handle, redactionKey: environmentKey,
}
