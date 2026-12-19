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
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        server.closeAllConnections?.()
        reject(new VibbitError('timeout', 'Authorization timed out. Run auth login again.'))
      }, 300000)
      let accepted = false
      server.on('request', async (req, res) => {
        const reply = (status, text) => {
          res.writeHead(status, {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
            Connection: 'close',
          })
          res.end(text)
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
          return reply(400, 'Invalid authorization callback.')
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
          reply(200, 'Vibbit is connected. Close this page and return to your agent.')
          resolve()
        } catch (error) {
          reply(400, 'Vibbit authorization did not complete. Return to your agent for details.')
          reject(error)
        }
      })
      showAuthorization(authorize.href, noOpen)
    })
  } finally {
    clearTimeout(timer)
    server.close()
    server.closeIdleConnections?.()
  }
}

module.exports = { login, requestTokens }
