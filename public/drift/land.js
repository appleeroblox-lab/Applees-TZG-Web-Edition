import { earthBiome } from '../earth-biomes.js?v=122'
// Adapted from Drift Terrain Lab land.js. Both physics and workers sample this field.
const { sin, cos, abs, min, max, hypot } = Math
const smooth = (t) => {
  t = max(0, min(1, t))
  return t * t * (3 - 2 * t)
}
export const SEA = -2,
  SIZE = 96
export function profile(b) {
  if (!b?.solid || b.landable === false) return null
  const earth = b.name === 'Earth' && !b.proto
  const methane = b.name === 'Titan'
  const wet = earth || methane || b.name === 'Proto Mars' || (b.proto && b.terrainBase === 'Mars')
  return {
    earth,
    wet,
    methane,
    seed: earth ? 0 : [...String(b.id)].reduce((n, c) => (31 * n + c.charCodeAt(0)) % 65521, 0),
  }
}
export function height(x, z, P) {
  const k = P.seed * 0.17
  const river = abs(x + 81 + 8 * sin(z * 0.04 + k)) - 12,
    lake = hypot(x - 124, z + 25) - 32
  const shore = min(river, lake, 232 - x + 13 * sin(z * 0.03 + k))
  const n = sin(x * 0.032 + k) + cos(z * 0.031 + k) + 0.45 * sin(x * 0.085 + z * 0.055)
  const peaks = smooth((abs(x) + abs(z) * 0.75 - 75) / 125)
  const hills = 1.9 * n + peaks * (16 + 7 * n + 4 * cos(z * 0.07 - x * 0.07 + k))
  const land = P.wet ? SEA + max(-32, min(shore * 0.48, 3.5)) + smooth(shore / 18) * hills + 0.23 * n : hills
  const pad = smooth(max(abs(x) - 56, abs(z + 10) - 44) / 18)
  const cave = smooth((16 - abs(x + 114)) / 8) * smooth((32 - abs(z + 38)) / 11)
  return land * pad * (1 - cave)
}
export function build(X, Z, step, P) {
  const p = [],
    c = [],
    i = [],
    grass = [],
    rocks = []
  let s = (X * 7349 + Z * 1567 + 723 + P.seed) >>> 0
  const rand = () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
  const n = SIZE / step,
    left = (X - 0.5) * SIZE,
    back = (Z - 0.5) * SIZE
  for (let b = 0; b <= n; b++)
    for (let a = 0; a <= n; a++) {
      const x = left + a * step,
        z = back + b * step
      let y = height(x, z, P)
      // Coincident border vertices even across the 2 m / 4 m LOD seam.
      if (step === 2 && (((!a || a === n) && b % 2) || ((!b || b === n) && a % 2)))
        y = (height(x - (a % 2) * 2, z - (b % 2) * 2, P) + height(x + (a % 2) * 2, z + (b % 2) * 2, P)) / 2
      const sand = P.wet ? smooth((SEA + 2 - y) / 1.55) : 0
      const stone = smooth((y - 8) / 17),
        v = 1 + 0.06 * sin(x * 0.41 + sin(z)) + 0.04 * cos(z * 0.38)
      p.push(x, y, z)
      for (let l = 0; l < 3; l++)
        c.push(v * ((1 - sand) * (P.ground[l] * (1 - stone) + P.accent[l] * stone) + sand * P.sand[l]))
      if (P.earth && hypot(x, z) > 100) {
        const biome = earthBiome(x, z),
          t = smooth((hypot(x, z) - 100) / 80) * (1 - sand) * (1 - stone)
        const tint =
          biome.sound === 'sand'
            ? [0.64, 0.47, 0.23]
            : biome.sound === 'snow'
              ? [0.74, 0.81, 0.86]
              : biome.tree === 'birch'
                ? [0.13, 0.36, 0.1]
                : null
        if (tint) for (let l = 0; l < 3; l++) c[c.length - 3 + l] += t * (tint[l] - c[c.length - 3 + l])
      }
      const j = a + b * (n + 1)
      if (a * b) i.push(j - n - 2, j - 1, j - n - 1, j - n - 1, j - 1, j)
    }
  for (let k = 0; k < 400; k++) {
    const x = left + rand() * SIZE,
      z = back + rand() * SIZE,
      y = height(x, z, P),
      r = rand()
    if (!openGround(x, y, z, P)) continue
    if (k < 22) rocks.push([x, y, z, 0.38 + 1.18 * r])
    else if (P.earth && y < 13 && earthBiome(x, z).sound === 'grass') grass.push([x, y, z, 0.7 + r])
  }
  return { p: new Float32Array(p), c: new Float32Array(c), i: new Uint16Array(i), grass, rocks }
}
export function openGround(x, y, z, P) {
  return !(
    (abs(x) < 56 && abs(z + 10) < 44) ||
    (abs(x + 114) < 12 && abs(z + 38) < 28) ||
    (P.wet && y < SEA + 1.75)
  )
}
