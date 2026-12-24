'use strict'

const { normalizeBase, VibbitError } = require('./client')

const profiles = {
  cn: { region: 'cn', apiBase: 'https://openapi.vibbit.cn/openapi/v1', webBase: 'https://app.vibbit.cn' },
}
function getProfile(region = 'cn') {
  if (!Object.hasOwn(profiles, region)) throw new VibbitError('configuration', 'This package connects to Vibbit China only (cn)')
  return profiles[region]
}
function profileForBase(base) {
  return Object.values(profiles).find(profile => profile.apiBase === normalizeBase(base))
}
function regionFromSite(site) {
  if (!site) return undefined
  let url
  try { url = new URL(site) } catch { throw new VibbitError('configuration', 'Use an official Vibbit site URL: https://app.vibbit.cn') }
  const profile = Object.values(profiles).find(item => item.webBase === url.origin)
  if (!profile || url.username || url.password) throw new VibbitError('configuration', 'Use an official Vibbit site URL: https://app.vibbit.cn')
  return profile.region
}
module.exports = { ...profiles.cn, getProfile, profileForBase, regionFromSite }
