import { liquidPalette } from './liquid-palette.js'
import { terrain, savePreference, selectBody } from './state.js'
import { height, SEA } from './land.js'
import { surfaceHeight } from '../surface.js?v=170'
import { padHeightAt } from '../surface-layout.js'

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
export function seatPlayers(surface, crew) {
  const p = surface.pos,
    collision = surface.collisions
  collision.ensure()
  const grounded = ['parked', 'countdown'].includes(surface.phase)
  if (grounded) {
    const target = collision.safeLanding(p.x, p.z) ?? collision.safeLanding(0, 0)
    if (!target) throw Error('No safe landing area')
    p.copy(target)
  } else {
    p.y = Math.max(p.y, surface.floor + 0.15)
    for (const b of collision.query(p.x - 5, p.z - 5, p.x + 5, p.z + 5))
      if (p.y + 5 > b.min.y && p.y - 5 < b.max.y) p.y = Math.max(p.y, b.max.y + 5)
    if (surface.landingTarget) {
      const safe = collision.safeLanding(surface.landingTarget.x, surface.landingTarget.z)
      if (safe) surface.landingTarget = safe
    }
  }
  crew.swimming = false
  if (!crew.onFoot) return
  const [ox, oz] = [crew.pos.x, crew.pos.z]
  for (let ring = 0; ring < 70; ring++) {
    for (let i = 0; i <= ring * 6; i++) {
      const a = (i * 2 * Math.PI) / (1 + ring * 6),
        x = ox + ring * Math.sin(a),
        z = oz + ring * Math.cos(a)
      const y = surfaceHeight(x, z) + padHeightAt(x, z)
      if ((surface.drift?.wet && y < SEA + 0.3) || collision.blockedCrew(x, z, y)) continue
      crew.pos.set(x, collision.floorAt(x, z, y + 0.65), z)
      crew.previousPos.copy(crew.pos)
      crew.velocityY = 0
      return
    }
  }
  throw Error('No safe walking area')
}
export async function prepare(stream, pos, quality, options, progress) {
  const deadline = performance.now() + 30000
  do {
    stream.update(pos, quality, options)
    if (stream.drift?.error) throw stream.drift.error
    if (performance.now() > deadline) throw Error('Terrain preparation timed out')
    const ratio = stream.drift?.progress ?? stream.originalProgress ?? 1
    progress(ratio)
    if (!stream.loadingVisible && ratio === 1) break
    await frame()
  } while (true)
}
export function installTerrain({
  surface,
  crew,
  view,
  stream,
  building,
  prospecting,
  travel,
  camera,
  settings,
  home,
  network,
  close,
  clear,
  notify,
  resume,
}) {
  const toggle = document.getElementById('newTerrainsExperiment')
  if (!toggle) return
  const sync = () => {
    const mp = network()
    const active = !!(mp?.entered || mp?.network?.room)
    toggle.disabled = active || !!mp?.network?.pendingRoom || terrain.busy || travel.loading
    toggle.checked = !active && terrain.enabled
    if (terrain.multiplayer !== active) {
      terrain.multiplayer = active
      if (terrain.enabled && !terrain.busy) void switchTo(terrain.enabled, true)
    }
  }
  const rebuild = async (report) => {
    const { quality, mobile, compatibility } = settings(),
      options = { mobile, compatibility, camera, dt: 0 }
    const preview = home()?.world
    if (preview?.session.active) {
      preview.enter(preview.session.body)
      await prepare(preview.stream, preview.session.crew.pos, quality, { mobile, compatibility }, (v) =>
        report(0.08 + 0.32 * v),
      )
    }
    selectBody(surface.body)
    if (!surface.active || !surface.body.solid) {
      report(1)
      return
    }
    view.build()
    report(0.43)
    building.key = null
    building.sync()
    prospecting.key = null
    prospecting.sync()
    if (view.bases.target) await view.bases.ready
    if (building.hallReady) await building.hallReady
    const pos = crew.onFoot ? crew.pos : surface.pos
    await prepare(stream, pos, quality, options, (v) => report(0.45 + 0.47 * v))
    surface.collisions.key = null
    seatPlayers(surface, crew)
    await prepare(stream, crew.onFoot ? crew.pos : surface.pos, quality, options, (v) =>
      report(0.92 + 0.07 * v),
    )
    surface.collisions.ensure()
    if (stream.drift) stream.drift.seated = true
    report(1)
  }
  async function switchTo(next, temporary = false) {
    if (terrain.busy) return
    const old = terrain.enabled,
      ship = surface.pos.clone(),
      person = crew.pos.clone(),
      target = surface.landingTarget?.clone()
    terrain.busy = true
    clear()
    close()
    sync()
    const report = travel.terrainProgress(next && !terrain.multiplayer)
    try {
      await frame()
      await frame()
      terrain.enabled = next
      await rebuild(report)
      if (!temporary) savePreference()
    } catch (error) {
      console.error(error)
      terrain.enabled = old
      surface.pos.copy(ship)
      crew.pos.copy(person)
      surface.landingTarget = target ?? null
      try {
        await rebuild(travel.terrainProgress(old && !terrain.multiplayer))
      } catch (restoreError) {
        console.error(restoreError)
        terrain.enabled = false
        selectBody(surface.body)
        if (surface.active) view.build()
        notify('Unable to complete terrain change. Original terrain selected.')
        return
      }
      notify('Terrain change failed. Previous terrain restored.')
    } finally {
      await frame()
      travel.dispose()
      terrain.busy = false
      sync()
      resume()
    }
  }
  toggle.onchange = () => {
    if (toggle.disabled || terrain.multiplayer) {
      sync()
      return
    }
    void switchTo(toggle.checked)
  }
  sync()
  return sync
}
export function underwater(view, camera, render) {
  const p = view.session.drift
  if (!p?.wet || camera.position.y >= SEA || height(camera.position.x, camera.position.z, p) >= SEA)
    return render()
  const scene = view.scene,
    fog = scene.fog,
    bg = scene.background,
    sky = view.skyDome,
    visible = sky?.visible
  const color = liquidPalette(p).fog
  scene.fog = new fog.constructor(color, 0.2, p.methane ? 14 : 29)
  scene.background = scene.fog.color
  if (sky) sky.visible = false
  try {
    return render()
  } finally {
    scene.fog = fog
    scene.background = bg
    if (sky) sky.visible = visible
  }
}
