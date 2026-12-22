import * as T from '../vendor/three.module.js'

// Positions are seeded in wind-relative world coordinates. The player
// selects the active cells only. No view matrix or camera rotation is used.
export function cloudField(scene) {
  const geometry = new T.IcosahedronGeometry(1, 0)
  const material = new T.MeshBasicMaterial({ fog: false, vertexColors: true })
  const colors = []
  const pos = geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getY(i) + 1) * 0.5
    colors.push(0.65 + 0.35 * u, 0.79 + 0.21 * u, 0.91 + 0.09 * u)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.InstancedMesh(geometry, material, 9 * 9 * 6)
  mesh.userData.clouds = true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  scene.add(mesh)
  const puff = new T.Object3D()
  function hash(i, j, k) {
    const a = Math.sin(i * 143.1 + j * 311.7 + k * 89.13) * 43758.545
    return a - Math.floor(a)
  }
  let anchorX, anchorZ, lastCover, lastLow
  return (x, z, time, under, weather, low) => {
    mesh.visible = !under
    if (under) return
    const cover = weather?.cloud ?? 0.25
    // MeshBasicMaterial bypasses sunlight. Match the sky in linear colour space.
    const day = weather?.day ?? 1
    const light = 1 - 0.54 * cover
    material.color.setRGB(
      light * (.013 + .987 * day),
      light * (.026 + .974 * day),
      light * (.055 + .985 * day)
    )
    const wind = time * 0.0019,
      ix = Math.floor((x - wind) / 92),
      iz = Math.floor(z / 92)
    // Wind is a uniform translation between cell/visibility updates.
    const localX = x - wind
    mesh.position.x = wind
    if (lastLow === low && lastCover === cover &&
        Math.abs(localX - anchorX) < 2 && Math.abs(z - anchorZ) < 2) return
    anchorX = localX
    anchorZ = z
    lastCover = cover
    lastLow = low
    let count = 0
    for (let i = ix - 4; i <= ix + 4; i++)
      for (let j = iz - 4; j <= iz + 4; j++) {
        const cx = (i + hash(i, j, 1) * 0.82) * 92 + wind,
          cz = (j + hash(i, j, 2) * 0.82) * 92
        const distance = Math.hypot(cx - x, cz - z)
        if (distance >= 365 || hash(i, j, 11) > 0.26 + 0.7 * cover) continue
        const fade = Math.min(1, (365 - distance) / 65)
        const y = 82 + hash(i, j, 3) * 29,
          size = (0.65 + 0.56 * hash(i, j, 4)) * fade
        const angle = hash(i, j, 5) * Math.PI,
          dx = Math.cos(angle),
          dz = Math.sin(angle)
        for (let k = 0; k < 6; k += low ? 2 : 1) {
          const a = (k - 2.5) * 11 * size,
            b = (hash(i, j, 10 + k) - 0.5) * 20 * size
          const r = (13 + hash(i, j, 20 + k) * 7) * size
          const h = r * (0.42 + 0.37 * Math.sin(k * 0.63))
          puff.position.set(cx - wind + a * dx - b * dz, y + h * 0.48, cz + a * dz + b * dx)
          puff.rotation.set(0, -angle + hash(i, j, 30 + k) * 0.55, 0)
          puff.scale.set(r * 1.35, h, r * 1.08)
          puff.updateMatrix()
          mesh.setMatrixAt(count++, puff.matrix)
        }
      }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }
}
