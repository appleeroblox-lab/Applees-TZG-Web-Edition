import { liquidPalette } from './liquid-palette.js'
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
export async function prepare(stream, pos, quality, options, progress) {
  const deadline = performance.now() + 30000
  do {
    stream.update(pos, quality, options)
    if (stream.drift?.error) throw stream.drift.error
    if (performance.now() > deadline) throw Error('Terrain preparation timed out')
    const ratio = stream.drift?.progress ?? 1
    progress(ratio)
    if (!stream.loadingVisible && ratio === 1) break
    await frame()
  } while (true)
}
