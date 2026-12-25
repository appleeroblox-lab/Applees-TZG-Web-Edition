import { earthBiome } from '../earth-biomes.js?v=122'
// Adapted from Drift Terrain Lab land.js. Both physics and workers sample this field.
const { sin, cos, abs, min, max, hypot } = Math
const smooth = (t) => {
  t = max(0, min(1, t))
  return t * t * (3 - 2 * t)
}
export const SEA = -2,
  SIZE = 96
// Integer lattice sampling keeps workers, map and walking physics in agreement.
function hash(x,z,seed) {
  let h = Math.imul(x,374761393) ^ Math.imul(z,668265263) ^ seed
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(x,z,scale,seed) {
  x /= scale
  z /= scale
  const i=Math.floor(x), j=Math.floor(z), u=smooth(x-i), v=smooth(z-j)
  const a=hash(i,j,seed), b=hash(i+1,j,seed), c=hash(i,j+1,seed), d=hash(i+1,j+1,seed)
  return 2*((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v)-1
}
export function profile(b) {
  if (!b?.solid || b.landable === false) return null
  const earth=b.name==='Earth'&&!b.proto, methane=b.name==='Titan'
  const wet=!!b.oceanWorld||earth||methane||b.name==='Proto Mars'||(b.proto&&b.terrainBase==='Mars')
  const seed=[...String(b.id)+'/'+b.name].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)
  const cratered=!wet&&!b.volcanic&&(b.type==='MOON'||/Moon|Mercury|Ceres|Phobos|Deimos/.test(b.name))
  return {oceanWorld:!!b.oceanWorld,earth,wet,methane,seed,cratered,volcanic:!!b.volcanic,
    scale:75+hash(1,1,seed)*65, relief:earth?36:methane?19:b.volcanic?59:cratered?17:24+hash(2,1,seed)*28,
    basinX:earth?494:420+hash(3,0,seed)*160, basinZ:earth?0:hash(4,0,seed)*260-130}
}
// A finite, warped sea with a broken island chain. Surrounding continents
// return to dry ground on every side, even beyond the map's viewing range.
function shoreline(x,z,P,warp,detail) {
  const seed=P.seed, dx=x-P.basinX, dz=z-P.basinZ
  let shore=hypot(dx,dz*.81)-260+warp*.8+detail*9
  if (shore<0) {
    const u=dx+warp*.3, v=dz+detail*8
    const i=Math.round(u/120), j=Math.round(v/120)
    const k=hash(i,j,seed+37)
    if ((!i&&!j)||k>.39) {
      const a=u-120*i-(i||j?(hash(i,j,seed+38)-.5)*26:0)
      const b=v-120*j-(i||j?(hash(i,j,seed+39)-.5)*26:0)
      const r=(!i&&!j?39:23+13*k)+detail*4
      shore=max(shore,r-hypot(a,b*(.82+.35*k)))
    }
  }
  const shift=P.earth?0:hash(8,9,seed)*70
  const river=max(abs(x+81+noise(z,17,76,seed+7)*10+detail*2)-13,abs(z+shift)-280)
  const lake=hypot(x-124,z+25)-32+detail*5
  return min(shore,river,lake)
}
export function height(x,z,P) {
  if(P.oceanWorld){
    // A raised shelf under the pad, hangar and dish, with a single tidal beach.
    const dx=x+16,dz=z+10
    const d=hypot(dx*.85,dz*1.16)
    const bed=SEA-.36+.08*noise(x,z,38,P.seed+4)
    if(d>105)return bed
    if(d<42)return 0
    const shore=67+noise(x,z,31,P.seed)*7+noise(x,z,11,P.seed+1)*2
    const dune=(.65+1.35*noise(x,z,14,P.seed+3))*smooth((d-42)/9)
    return dune*(1-smooth((d-52)/10))+bed*smooth((d-shore+9)/17)
  }
  const pad=smooth(max(abs(x)-56,abs(z+10)-44)/18)
  if (!pad) return 0
  const cave=smooth((16-abs(x+114))/8)*smooth((32-abs(z+38))/11)
  if (cave===1) return 0
  const seed=P.seed
  const warp=noise(x,z,145,seed)*31, u=x+warp, v=z+noise(x,z,118,seed+1)*28
  const detail=noise(u,v,28,seed+2)
  const low=noise(u,v,P.scale,seed+3)
  const ridge=1-abs(noise(u,v,81,seed+4))
  const belt=smooth((noise(u,v,205,seed+5)+.45)*1.18)
  let hills=3.5+low*3.1+detail*1.25+P.relief*belt*(.19+.81*ridge*ridge)
  if (P.cratered||P.volcanic) {
    const i=Math.round(x/170),j=Math.round(z/170)
    const a=x-i*170-(hash(i,j,seed+10)-.5)*42
    const b=z-j*170-(hash(i,j,seed+11)-.5)*42
    const r=hypot(a,b)/(31+hash(i,j,seed+12)*26)
    if(P.volcanic) hills+=37*smooth(1-r)-13*smooth(1-r*4)
    else hills+=4*smooth(1-abs(r-.76)*4)-8*smooth((.76-r)*2)
  }
  // Ease relief into the plain independently of the rectangular build area.
  // Leave channels and the lake deep enough for swimming near the base.
  const rise=smooth((hypot(x,z+10)-58+detail*7)/75)
  hills=low*1.2*(1-rise)+hills*rise
  if(P.wet) {
    const shore=shoreline(x,z,P,warp,detail)
    hills=SEA+max(-21,min(shore*.38,3))+smooth(shore/44)*hills
  }
  return hills*pad*(1-cave)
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
