'use strict'

const { createClient, VibbitError } = require('../lib/client')
const tasks = require('../lib/tasks')
const { login } = require('./oauth')
const { sessionFor } = require('./session')

// Resolve credentials before tasks.submit writes a journal. Retry only a rejected read,
// never replay a submission or the whole workflow when a later poll returns 401.
async function createOAuthClient(config, { timeoutMs } = {}, session = sessionFor(config)) {
  const base = config.resource
  let token = await session.accessToken()
  async function request(method, ...args) {
    let refreshed = false
    while (true) {
      const key = token
      try {
        return await createClient({ base, key, timeoutMs }).request(method, ...args)
      } catch (error) {
        if (error.ambiguous) throw error
        if (error.http_status === 403 || error.code === 403) {
          error.kind = 'forbidden'
          error.message = 'The account or workspace does not have permission for this operation.'
          throw error
        }
        if (error.http_status !== 401 && error.code !== 401) throw error
        if (method !== 'GET') {
          // Renew for future calls only. Keep the original rejection for the submission journal.
          try {
            token = await session.accessToken(key)
            error.kind = 'api'
            error.message = 'The request was rejected and was not retried. The session has been renewed.'
          } catch (refreshError) {
            error.kind = refreshError.kind || 'configuration'
            error.message =
              error.kind === 'authentication_required'
                ? 'The request was rejected and was not retried. Run auth login to sign in again.'
                : 'The request was rejected and was not retried. Check your session again later.'
          }
          throw error
        }
        if (refreshed) {
          await session.logout(key)
          throw new VibbitError('authentication_required', 'Authorization expired. Run auth login again.')
        }
        token = await session.accessToken(key)
        refreshed = true
      }
    }
  }
  return { base, request }
}

async function execute(config, argv) {
  const [command, action, value] = argv
  if (command === 'auth') {
    const session = sessionFor(config)
    if (action === 'login' && (argv.length === 2 || (argv.length === 3 && value === '--no-open'))) {
      const exchange = await session.beginLogin()
      await login(config, exchange, value === '--no-open')
      return { ok: true, logged_in: true }
    }
    if (action === 'status' && argv.length === 2)
      return { ok: true, logged_in: await session.loggedIn() }
    if (action === 'logout' && argv.length === 2) {
      await session.logout()
      return { ok: true, logged_in: false }
    }
  }
  if (command === 'status' && action === '--task-id' && argv.length === 3) {
    return tasks.status(await createOAuthClient(config), value, { image_archive_policy: 'skip' })
  }
  throw new VibbitError(
    'input',
    'Usage: auth login [--no-open] | auth status | auth logout | status --task-id <task_id>'
  )
}

async function run(config, argv = process.argv.slice(2)) {
  let output
  try {
    output = await execute(config, argv)
  } catch (error) {
    process.exitCode = 1
    const { http_status, code, request_id, task_id, status } = error
    const kind = error.kind || 'configuration'
    const message = error instanceof VibbitError ? error.message : 'Cannot access the local authorization record.'
    output = { ok: false, error: { kind, message, http_status, code, request_id, task_id, status } }
  }
  process.stdout.write(
    JSON.stringify({ host: config.host, environment: config.environment, ...output }) + '\n'
  )
}

module.exports = { run, execute, createOAuthClient }
