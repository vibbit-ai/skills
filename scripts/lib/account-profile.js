'use strict'

const { normalizeBase, VibbitError } = require('./client')

const profiles = {
  cn: { region: 'cn', apiBase: 'https://openapi.vibbit.cn/openapi/v1', webBase: 'https://app.vibbit.cn' },
  global: { region: 'global', apiBase: 'https://openapi.vibbit.ai/openapi/v1', webBase: 'https://app.vibbit.ai' },
}
function getProfile(region = 'global') {
  if (!Object.hasOwn(profiles, region)) throw new VibbitError('configuration', 'Choose a Vibbit region: cn or global')
  return profiles[region]
}
function profileForBase(base) {
  return Object.values(profiles).find(profile => profile.apiBase === normalizeBase(base))
}
function regionFromSite(site) {
  if (!site) return undefined
  let url
  try { url = new URL(site) } catch { throw new VibbitError('configuration', 'Use an official Vibbit site URL: https://app.vibbit.cn or https://app.vibbit.ai') }
  const profile = Object.values(profiles).find(item => item.webBase === url.origin)
  if (!profile || url.username || url.password) throw new VibbitError('configuration', 'Use an official Vibbit site URL: https://app.vibbit.cn or https://app.vibbit.ai')
  return profile.region
}
module.exports = { ...profiles.global, getProfile, profileForBase, regionFromSite }
