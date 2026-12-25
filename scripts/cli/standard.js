'use strict'

const path = require('node:path')
const { clients, environments, comprehensiveCampaign } = require('./clients.json')
const { execute, createOAuthClient } = require('./cli')
const { sessionFor } = require('./session')
const { readPrivate, writePrivate, storageDirectory } = require('../lib/auth-store')
const { getProfile, regionFromSite } = require('../lib/account-profile')
const { accountLinks, recoveryAction } = require('../lib/account-actions')
const { VibbitError } = require('../lib/client')

const utilities = {
  auth: 'login [--no-open] | status [--check] | logout [--region cn | --site https://app.vibbit.cn]',
  account_select: '--region cn (verify and remember an existing login)',
  account_links: 'Offline avatar, pricing and billing links for the selected site',
}
const environment = {
  local_scripts: {
    'scripts/speaker-text.js': 'Export timestamped speech by speaker',
    'scripts/variants.js': 'Prepare alternate openings for one product ad',
    'scripts/cut-clips.js': 'Prepare highlight edits with rebased subtitles',
    'scripts/check-subtitles.js': 'Check cue numbers and timing',
    'scripts/captions.js': 'Merge bilingual subtitles or prepare a render',
    'scripts/video-settings.js': 'Read recorded video settings without submitting a task',
  },
  env: ['VIBBIT_REGION (cn)', 'VIBBIT_STATE_DIR (local task journals)'],
  account_selection: 'The standalone CLI currently supports Vibbit China only.',
}
const flags = { account_select: [], account_links: [] }

function preferences() {
  return { VIBBIT_CONFIG_DIR: path.join(storageDirectory({}), 'oauth') }
}

async function resolveAccount({ region, site } = {}) {
  const hint = regionFromSite(site)
  region ||= process.env.VIBBIT_REGION
  let source = 'explicit'
  if (!region) {
    // Reuse only the previous site preference on upgrade. Leave plugin settings untouched.
    const saved =
      (await readPrivate('standard-site.json', preferences())) ??
      (await readPrivate('account.json', {}))
    if (saved && (saved.version !== 1 || typeof saved.region !== 'string' || !saved.region))
      throw new VibbitError('configuration', 'Select Vibbit China with --region cn')
    region = saved?.region || hint || 'cn'
    source = saved ? 'saved' : hint ? 'site' : 'default'
  }
  if (region !== 'cn' || (hint && hint !== 'cn'))
    throw new VibbitError('configuration', 'This CLI only supports Vibbit China. Use --region cn.')
  const { apiBase } = getProfile(region)
  const environment = 'cn-prd'
  const config = {
    host: 'standard',
    utmCampaign: comprehensiveCampaign,
    ...clients.standard,
    environment,
    ...environments[environment],
  }
  if (config.resource !== apiBase)
    throw new VibbitError(
      'configuration',
      'The OAuth resource does not match the selected Vibbit site'
    )
  return { region, base: apiBase, selection_source: source, config }
}

async function remember(region) {
  await writePrivate('standard-site.json', { version: 1, region }, preferences())
}

async function clientFor(account, options, context = {}) {
  const session = sessionFor(account.config)
  const client = await createOAuthClient(account.config, options, session)
  if (context.audio) {
    context.key = session.bindingId()
    if (!context.key)
      throw new VibbitError(
        'authentication_required',
        'Sign in again with auth login to prepare audio tracks'
      )
  }
  return client
}

async function auth(argv, parseArgs, context) {
  const [, action, ...args] = argv
  const allowed = { login: ['no-open'], status: ['check'], logout: [] }
  if (!Object.hasOwn(allowed, action)) throw new VibbitError('input', utilities.auth)
  const { flags } = parseArgs([action, ...args])
  for (const option of Object.keys(flags)) {
    if (!['region', 'site', ...allowed[action]].includes(option))
      throw new VibbitError('input', 'Unsupported option for auth ' + action)
  }
  const account = await resolveAccount(flags)
  const { config, region, base, selection_source } = account
  context.base = base
  const command = ['auth', action]
  if (flags['no-open']) command.push('--no-open')
  const result = await execute(config, command)
  if (action === 'login') await remember(region)
  if (flags.check) {
    if (result.logged_in) await (await clientFor(account)).request('GET', '/health')
    result.verified = result.logged_in
  }
  return { ...result, host: config.host, environment: config.environment, region, selection_source }
}

async function handle(command, flags, account, clientFor) {
  const { base, selection_source, region } = account
  const { links } = accountLinks(base)
  const result = { ok: true, base, region, selection_source, links }
  if (command === 'account_select') {
    if (!flags.region) throw new VibbitError('input', 'account_select requires --region cn')
    if (process.env.VIBBIT_REGION && process.env.VIBBIT_REGION !== region)
      throw new VibbitError(
        'configuration',
        'Update VIBBIT_REGION before switching your default site'
      )
    await (await clientFor()).request('GET', '/health')
    await remember(region)
    return { ...result, selected: true, verified: true }
  }
  return result
}

function recover(value, base) {
  const action = recoveryAction(value, base)
  if (action?.kind !== 'authentication') return action
  if (!['authentication_required', 'invalid_grant', 'authentication'].includes(value.kind)) return
  return {
    ...action,
    next:
      'Run auth login --region ' +
      action.region +
      ' and authorize in your browser. Check the original task before continuing.',
  }
}

module.exports = {
  utilities,
  environment,
  flags,
  resolveAccount,
  clientFor,
  auth,
  handle,
  recoveryAction: recover,
}
