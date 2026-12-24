'use strict'

const http = require('node:http')
const { createHash, randomBytes } = require('node:crypto')
const { execFile } = require('node:child_process')
const { VibbitError } = require('../lib/client')
const { validKey } = require('../lib/auth-store')

async function requestTokens(config, grant) {
  let response, data
  try {
    response = await fetch(config.issuer + '/oauth2/token', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      body: new URLSearchParams({
        client_id: config.clientId,
        resource: config.resource,
        ...grant,
      }),
    })
    data = await response.json()
  } catch {
    throw new VibbitError('transport', 'Cannot reach Vibbit authorization. Try again later.')
  }
  if (!response.ok) {
    if (data?.error === 'invalid_grant') {
      throw new VibbitError('invalid_grant', 'Authorization expired. Run auth login again.')
    }
    throw new VibbitError('oauth', 'Vibbit rejected the token request.', { http_status: response.status })
  }
  if (
    typeof data?.token_type !== 'string' ||
    data.token_type.toLowerCase() !== 'bearer' ||
    !validKey(data.access_token) ||
    !validKey(data.refresh_token) ||
    !Number.isSafeInteger(data.expires_in) ||
    data.expires_in <= 0 ||
    (data.scope !== undefined && data.scope !== 'vibbit:openapi')
  ) {
    throw new VibbitError('protocol', 'Vibbit returned an incomplete authorization response.')
  }
  const now = Date.now()
  return {
    issuer: config.issuer,
    client_id: config.clientId,
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: now + data.expires_in * 1000,
    // The CLI clients rotate refresh tokens with a 30-day TTL. OAuth reports only the access TTL.
    refresh_expires_at: now + 30 * 24 * 60 * 60 * 1000,
  }
}

async function skillConsentUrl(authorize, config) {
  // The issuer creates the request but drops UTM parameters on its redirect.
  let consent
  try {
    const response = await fetch(authorize, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    })
    if (response.status === 302) consent = new URL(response.headers.get('location'))
  } catch {
    throw new VibbitError('transport', 'Cannot reach Vibbit authorization. Try again later.')
  }
  if (
    consent?.origin !== config.webBase ||
    consent.username ||
    consent.password ||
    consent.pathname !== '/oauth/mcp/consent' ||
    !new URLSearchParams(consent.hash.slice(1)).get('request')
  ) {
    throw new VibbitError('protocol', 'Vibbit returned an invalid authorization URL.')
  }
  consent.searchParams.set('utm_source', config.host + '_skill')
  consent.searchParams.set('utm_campaign', config.utmCampaign)
  return consent.href
}

function showAuthorization(url, noOpen) {
  const manual = () => process.stderr.write(JSON.stringify({ verification_url: url }) + '\n')
  if (noOpen) return manual()
  const program = { darwin: 'open', linux: 'xdg-open', win32: 'rundll32.exe' }[process.platform]
  if (!program) return manual()
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url]
  execFile(program, args, { timeout: 5000, windowsHide: true }, error => {
    if (error) manual()
  })
}

// Keep the loopback page self-contained. Only use fixed labels, never callback parameters.
function callbackPage({ host, webBase }, title, success, nonce) {
  const client = host === 'standard' ? 'Vibbit CLI' : host === 'doubao' ? 'Doubao' : 'WorkBuddy'
  const workbenchLink = success
    ? `<a href="${webBase}" target="_blank" rel="noopener noreferrer">Open Vibbit workspace ↗</a>`
    : ''
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Vibbit</title>
  <script nonce="${nonce}">history.replaceState(null, '', location.pathname)</script>
  <style nonce="${nonce}">
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; text-align: center;
      background: #f6f6f4; color: #1b1b1a; font: 15px/1.6 system-ui, sans-serif }
    main { width: min(420px, calc(100% - 40px)); margin: 32px 0 }
    header { display: flex; align-items: center; justify-content: center; gap: 9px;
      margin-bottom: 22px; font-size: 23px; font-weight: 700; letter-spacing: -0.7px }
    section { padding: 40px 20px; background: white; border: 1px solid #e5e5e2;
      border-radius: 20px; box-shadow: 0 12px 36px #22221b08 }
    h1 { margin: 12px 0 6px; font-size: 24px }
    p { margin: 0; color: #535351 }
    strong { color: #1b1b1a }
    small { display: block; margin-top: 20px; color: #6b6b67; font-size: 13px }
    a { display: inline-block; margin-top: 12px; color: #535351; font-size: 14px; text-underline-offset: 3px }
    a:hover { color: #1b1b1a }
  </style>
</head>
<body>
  <main>
    <header>
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 512 512">
        <radialGradient id="rays"><stop offset=".25"/><stop offset="1" stop-color="white"/></radialGradient>
        <rect width="512" height="512" rx="128"/>
        <path d="M153 176L270 268 329 144M270 268L149 344" stroke="url(#rays)" stroke-width="64" stroke-linecap="round"/>
        <path fill="#ff624f" d="M249 283a32 32 0 0 1 39-42l123 35a32 32 0 0 1-2 62l-52 10v39a32 32 0 0 1-62 12Z"/>
      </svg>
      Vibbit
    </header>
    <section>
      <svg aria-hidden="true" width="56" height="56" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r="28" fill="${success ? '#e7f7ee' : '#fff0e9'}"/>
        <path d="${success ? 'M16 28l8 8 16-17' : 'M28 16v14m0 9v.2'}" fill="none"
          stroke="${success ? '#168451' : '#bd4d24'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <h1>${title}</h1>
      <p>Return to <strong>${client}</strong> ${success ? 'to continue using Vibbit Skills.' : 'for details.'}</p>
      <small>You can close this page.</small>
      ${workbenchLink}
    </section>
  </main>
</body>
</html>`
}

async function login(config, exchange, noOpen) {
  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const server = http.createServer()
  await new Promise((resolve, reject) => {
    server.once('error', () => reject(new VibbitError('callback', 'Cannot listen for the local authorization callback.')))
    server.listen(0, '127.0.0.1', resolve)
  })
  const host = '127.0.0.1:' + server.address().port
  const redirect = 'http://' + host + config.callbackPath
  const authorize = new URL('/oauth2/authorize', config.issuer)
  authorize.search = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: redirect,
    scope: 'vibbit:openapi',
    resource: config.resource,
    state,
    code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  })

  let timer
  try {
    const url = config.utmCampaign ? await skillConsentUrl(authorize, config) : authorize.href
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        server.closeAllConnections?.()
        reject(new VibbitError('timeout', 'Authorization timed out. Run auth login again.'))
      }, 300000)
      let accepted = false
      server.on('request', async (req, res) => {
        const reply = (status, title) => {
          const nonce = randomBytes(16).toString('base64')
          res.writeHead(status, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'`,
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
            Connection: 'close',
          })
          res.end(callbackPage(config, title, status === 200, nonce))
        }
        const [path, query] = req.url.split('?')
        const params = new URLSearchParams(query)
        if (
          accepted ||
          req.method !== 'GET' ||
          req.headers.host !== host ||
          path !== config.callbackPath ||
          params.getAll('state').length !== 1 ||
          params.get('state') !== state
        ) {
          return reply(400, 'Invalid authorization callback')
        }
        accepted = true
        clearTimeout(timer)
        try {
          if (params.get('error') === 'access_denied')
            throw new VibbitError('cancelled', 'Authorization cancelled.')
          if (params.has('error') || params.getAll('code').length !== 1 || !params.get('code')) {
            throw new VibbitError('oauth', 'Authorization did not complete. Run auth login again.')
          }
          await exchange({
            grant_type: 'authorization_code',
            code: params.get('code'),
            redirect_uri: redirect,
            code_verifier: verifier,
          })
          reply(200, 'Authorization successful')
          resolve()
        } catch (error) {
          reply(400, 'Authorization incomplete')
          reject(error)
        }
      })
      showAuthorization(url, noOpen)
    })
  } finally {
    clearTimeout(timer)
    server.close()
    server.closeIdleConnections?.()
  }
}

module.exports = { login, requestTokens }
