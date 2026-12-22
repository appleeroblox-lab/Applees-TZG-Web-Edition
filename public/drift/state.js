import { profile } from './land.js'
const key = 'tzg-new-terrains-v1'
export const terrain = { enabled: false, multiplayer: false, busy: false, field: null, body: null }
try {
  terrain.enabled = globalThis.localStorage?.getItem(key) === 'on'
} catch {}
export function selectBody(body) {
  terrain.body = body
  terrain.field = terrain.enabled && !terrain.multiplayer ? profile(body) : null
  return terrain.field
}
export function savePreference() {
  try {
    localStorage.setItem(key, terrain.enabled ? 'on' : 'off')
  } catch {}
}
export const warning =
  'The New Terrains experiment is currently not supported in multiplayer. Please disable New Terrains in Settings → Experiments before joining.'
export function denyJoin() {
  if (terrain.multiplayer || (!terrain.enabled && !terrain.busy)) return false
  if (typeof document !== 'undefined') {
    let panel = document.getElementById('terrainJoinWarning')
    if (!panel) {
      panel = document.createElement('dialog')
      panel.id = 'terrainJoinWarning'
      panel.style.cssText =
        'max-width:min(90vw,430px);color:white;background:#1264ae;border:3px solid white;border-radius:18px;padding:20px'
      panel.innerHTML = '<h2>Unable to Join Multiplayer</h2><p></p><button type="button">OK</button>'
      panel.querySelector('p').textContent = warning
      panel.querySelector('button').onclick = () => panel.close()
      document.body.append(panel)
    }
    if (!panel.open) panel.showModal()
  }
  return true
}
