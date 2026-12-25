import { liquidPalette } from './liquid-palette.js'
import { graphicsPolicy } from '../graphics-policy.js?v=182'
import { cloudField } from './clouds.js'
import { terrainMaterial, addTerrainDetail } from '../terrain-detail.js?v=122'
import * as T from '../vendor/three.module.js'
import { surfacePalette } from '../surface-palette.js'
import { sceneryPoints } from '../tree-data.js?v=170'
import { build, openGround, SEA, SIZE } from './land.js'
import { loadSite } from './models.js'

const box = (kind, x, z, w, d, y, h) => ({
  kind,
  min: { x: x - w, y, z: z - d },
  max: { x: x + w, y: y + h, z: z + d },
})
const shade = (color) => new T.MeshLambertMaterial({ color })
const rgb = (color) => new T.Color(color).toArray()
function dispose(root) {
  root.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
    if (o.isInstancedMesh) o.dispose()
  })
  root.removeFromParent()
}
function cave(group, boxes, color) {
  // A rock ridge over a traversable passage. Floor is part of the heightmap.
  const mat = shade(color)
  mat.color.multiplyScalar(0.72)
  for (const side of [-1, 1]) {
    const wall = new T.Mesh(new T.BoxGeometry(6, 7, 36), mat)
    wall.position.set(-114 + side * 7, 3.48, -38)
    group.add(wall)
    boxes.push(box('cave wall', wall.position.x, -38, 3, 18, -0.1, 7.1))
  }
  const roof = new T.Mesh(new T.BoxGeometry(20, 3, 36), mat)
  roof.position.set(-114, 8, -38)
  group.add(roof)
  boxes.push(box('cave roof', -114, -38, 10, 18, 6.5, 3))
  for (let i = 0; i < 6; i++) {
    const b = new T.Mesh(new T.DodecahedronGeometry(1), mat)
    b.scale.set(12, 4 + Math.sin(i), 7)
    b.position.set(-114, 8, -52 + i * 5.5)
    group.add(b)
    boxes.push(box('ridge', -114, b.position.z, 10, 3, 9, 2 + Math.sin(i)))
  }
}
// One additive draw for all road pools, no per-lamp shadow maps.
function roadLighting(boxes) {
  const lights = boxes.filter(b => b.beam)
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { strength: { value: 0.35 } },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 offset;
      void main(){
        offset=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec2 offset;
      uniform float strength;
      void main(){
        #include <logdepthbuf_fragment>
        float a=max(0.,1.-dot(offset,offset));
        gl_FragColor=vec4(1.,.73,.36,strength*a*a);
      }`
  })
  const pools = new T.InstancedMesh(new T.PlaneGeometry(6,6).rotateX(-Math.PI/2), material, lights.length)
  lights.forEach(({beam:[x,z]},i)=>pools.setMatrixAt(i,new T.Matrix4().makeTranslation(x,.055,z)))
  return pools
}
function liquid(P) {
  const palette = liquidPalette(P)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      limit: { value: 160 },
      clock: { value: 0 },
      wind: { value: 1 },
      daylight: { value: 1 },
      sunDirection: {value: new T.Vector3(0,1,0)},
      oceanWorld: { value: P.oceanWorld ? 1 : 0 },
      tint: { value: new T.Vector3(...palette.surface) },
      horizon: { value: new T.Vector3(...palette.horizon) },
    },
    vertexShader: `
 #include <common>
 #include <logdepthbuf_pars_vertex>
 uniform float clock,wind; varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;
 p.y+=.075*wind*sin(p.x*.57+clock)*cos(p.z*.6+clock*.72);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #include <logdepthbuf_vertex>
 }`,
    fragmentShader: `
 #include <common>
 #include <logdepthbuf_pars_fragment>
 uniform vec3 sunDirection; uniform float oceanWorld,limit,clock,wind,daylight; uniform vec3 tint,horizon; varying vec3 p;
 void main(){
 #include <logdepthbuf_fragment>
 vec2 delta=p.xz-cameraPosition.xz;
 float d2=dot(delta,delta);
 if(d2>=limit*limit)discard;
 float visibility=1.-smoothstep(limit*.52,limit,sqrt(d2));
 vec3 v=normalize(cameraPosition-p);
 float a=sin(p.x*3.+p.z*4.+clock*2.)*.08+sin(p.z*1.3+clock)*.13;
 vec3 n=normalize(vec3(a*wind,1.,.17*cos(p.z*3.+clock+a*8.)));
 float light=pow(max(dot(reflect(-normalize(vec3(.4,.65,-.8)),n),v),0.),46.);
 float f=pow(1.-abs(v.y),3.);

 if(oceanWorld>.5){
  float chop=sin(p.x*1.17+p.z*2.3-clock*1.3)*.45+sin(p.z*4.8+p.x*.32+clock*2.)*.32+sin(p.z*.53-clock+p.x*.12)*.23;
  vec3 deep=mix(vec3(.015,.085,.16),vec3(.015,.29,.39),daylight);
  vec3 rim=mix(vec3(.19,.29,.39),vec3(.48,.78,.87),daylight);
  float trail=pow(max(0.,dot(normalize(-v.xz+vec2(.0001)),normalize(sunDirection.xz))),35.)*daylight;
  float glitter=smoothstep(.28,.92,chop+.13*sin(p.z*8.+clock));
  vec3 wave=mix(deep,rim,f)+chop*.048+vec3(1.,.55,.19)*trail*(.09+glitter*.92);
  gl_FragColor=vec4(wave,(.48+.46*f)*visibility);return;
 }
 vec3 water=mix(tint,horizon,f)+a*.25;
 gl_FragColor=vec4(water*mix(vec3(.08,.14,.24),vec3(1.),daylight)+light*.85*daylight,(.64+.24*f)*visibility);}`,
  })
  return new T.Mesh(new T.BufferGeometry(), mat)
}

// Rebuild only on a streaming radius change. The lattice stays anchored
// across chunk boundaries because each 96-unit chunk spans eight cells.
function fitLiquid(mesh, limit) {
  if (mesh.userData.limit === limit) return
  mesh.userData.limit = limit
  const cells = 2 * Math.ceil((limit + SIZE / 2) / 12)
  mesh.geometry.dispose()
  mesh.geometry = new T.PlaneGeometry(cells * 12, cells * 12, cells, cells).rotateX(-Math.PI / 2)

}
export class DriftWorld {
  constructor(stream, body, field) {
    this.stream = stream
    this.body = body
    this.session = stream.view.session
    this.root = new T.Group()
    stream.group.add(this.root)
    this.chunks = new Map()
    this.cache = new Map()
    this.queue = []
    this.wanted = new Map()
    this.radius = 4
    this.exiting = new Map()
    this.fadePool = new Map()
    this.slow = 0
    this.clock = 0
    const palette = surfacePalette(body)
    this.P = {
      ...field,
      ground: field.oceanWorld ? [.19,.31,.23] : field.earth ? [0.17, 0.49, 0.054] : rgb(palette.ground),
      accent: field.earth ? [0.29, 0.3, 0.28] : rgb(palette.accent),
      sand: field.oceanWorld ? [.87,.68,.43] : field.earth ? [0.8, 0.65, 0.35] : rgb(palette.ground).map((v) => v * 1.25),
    }
    const stone = field.earth ? 0x868781 : palette.accent
    this.parts = [
      [new T.CylinderGeometry(0.17, 0.26, 2.7, 6), shade(0x744635)],
      [new T.ConeGeometry(1.7, 3.5, 7), shade(0x246939)],
      [new T.ConeGeometry(1.23, 2.7, 7), shade(0x348a3c)],
      [new T.ConeGeometry(0.17, 0.53, 3), shade(0x82c533)],
      [new T.DodecahedronGeometry(1), shade(stone)],
    ]
    this.mat = body.volcanic ? terrainMaterial(body) : new T.MeshLambertMaterial({ vertexColors: true })
    this.dummy = new T.Object3D()
    if (field.earth) this.clouds = cloudField(this.root)
    this.fixed = []
    if(!field.oceanWorld)cave(this.root, this.fixed, stone)
    if (field.wet) {
      this.water = liquid(field)
      this.root.add(this.water)
    }
    this.site = loadSite(field.earth)
      .then(({ model, boxes }) => {
        if (this.dead) {
          dispose(model)
          return
        }
        this.pools = roadLighting(boxes)
        this.root.add(model, this.pools)
        this.fixed.push(...boxes)
        const footprints = boxes.filter((b) => b.min.y === 0 && !b.beam)
        const plates = new T.InstancedMesh(
          new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
          new T.MeshBasicMaterial({ color: 0x202639, transparent: true, opacity: 0.22, depthWrite: false }),
          footprints.length,
        )
        footprints.forEach(({ min, max }, i) => {
          const matrix = new T.Matrix4().makeScale(max.x - min.x + 1.6, 1, max.z - min.z + 1.15)
          matrix.setPosition((min.x + max.x) / 2 + 0.44, 0.066, (min.z + max.z) / 2 + 0.18)
          plates.setMatrixAt(i, matrix)
        })
        this.root.add(plates)
        this.session.baseModel = model
        this.session.baseColliders = this.fixed
        this.session.baseRevision = (this.session.baseRevision || 0) + 1
        this.siteReady = true
      })
      .catch((error) => {
        this.error = error
      })
    if (typeof Worker !== 'undefined')
      try {
        this.worker = new Worker(new URL('./worker.js?v=327', import.meta.url), { type: 'module' })
        this.worker.onmessage = (e) => this.receive(e.data)
        this.worker.onerror = (e) => {
          e.preventDefault()
          this.worker?.terminate()
          this.worker = null
          this.queue.unshift(this.job)
          this.job = null
        }
      } catch {}
  }
  receive(mesh) {
    if (this.dead) return
    const job = this.job
    this.job = null
    if (!job) return
    this.cache.set(job.id, mesh)
    if (this.cache.size > 90) this.cache.delete(this.cache.keys().next().value)
    if (this.wanted.get(job.key) === job.id) this.mount(job, mesh)
    if (this.worker) this.pump()
  }
  pump() {
    if (this.job || this.dead) return
    for (let n = 0; n < 2 && this.queue.length; n++) {
      const job = this.queue.shift()
      if (!job || this.wanted.get(job.key) !== job.id || this.chunks.get(job.key)?.name === job.id) continue
      const cached = this.cache.get(job.id)
      if (cached) {
        this.mount(job, cached)
        continue
      }
      this.job = job
      const data = [job.x, job.z, job.step, this.P]
      if (this.worker) this.worker.postMessage(data)
      else this.receive(build(...data))
      break
    }
  }
  instances(g, part, points, offset, width = 1, sy = width) {
    if (!points.length) return
    const m = new T.InstancedMesh(...this.parts[part], points.length),
      d = this.dummy
    for (let i = 0; i < points.length; i++) {
      const [x, y, z, r] = points[i]
      d.position.set(x, y + r * offset, z)
      d.rotation.y = x
      d.scale.set(width * r, sy * r, width * r)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
    }
    if (part === 3) {
      m.userData.blades = points.length
      m.computeBoundingSphere()
      m.count = Math.round(points.length * this.stream.grassAmount / 100)
    }
    m.userData.tree = part < 3
    m.castShadow = part < 3
    m.receiveShadow = true
    g.add(m)
  }
  mount(job, data) {
    const { key, id, x, z, step } = job,
      g = new T.Group(),
      geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(data.p, 3))
    geo.setAttribute('color', new T.BufferAttribute(data.c, 3))
    geo.setIndex(new T.BufferAttribute(data.i, 1))
    geo.computeVertexNormals()
    if (this.body.volcanic) addTerrainDetail(geo, this.body)
    const land = new T.Mesh(geo, this.mat)
    land.userData.terrain = true
    land.receiveShadow = true
    g.add(land)
    const previous = this.chunks.get(key)
    g.userData.job = job
    g.userData.data = data
    this.decorate(g)
    this.drop(key)
    this.chunks.set(key, g)
    this.root.add(g)
    const distant = Math.hypot(x - this.centerX, z - this.centerZ) > 1
    if (this.animate && !previous && distant && (this.stream.animations.loading || this.stream.animations.fade)) {
      g.userData.enter = 0
      this.paint(g, 0)
    }
    if (this.animate && previous && this.stream.animations.trees) {
      g.userData.treeBlend = 0
      this.paintTrees(g, 0)
    }
    this.refreshTrees()
  }
  decorate(g) {
    const {job: {x, z, step, key}, data} = g.userData
    for (let i = g.children.length - 1; i > 0; i--) {
      const m = g.children[i]
      this.restoreMaterial(m)
      g.remove(m)
      m.dispose()
    }
    const colliders = [],
      s = this.stream
    g.name = g.userData.job.id
    g.userData.trees = []
    if (s.decorations) {
      if (this.P.earth) {
        const cut = this.session.prospecting?.economy?.depleted
        const trees = sceneryPoints(this.body, x, z, 32).filter(
          (p) => p.tree && !cut?.has(p.id) && openGround(p.x, p.y, p.z, this.P),
        )
        const points = trees.map((p) => [p.x, p.y, p.z, p.size])
        g.userData.trees = trees
        if (step === 2) {
          this.instances(g, 0, points, 1)
          this.instances(g, 1, points, 2.6)
          this.instances(g, 2, points, 4.05)
        } else this.instances(g, 1, points, 2.2, 1, 1.52)
        for (const [a, y, b, r] of points)
          colliders.push(box('tree', a, b, 0.24 * r, 0.24 * r, y - 0.3, 4 * r))
        if (step === 2)
          this.instances(
            g,
            3,
            data.grass,
            0.16,
          )
      }
      this.instances(g, 4, data.rocks, 0.18, 1, 0.76)
      for (const [a, y, b, r] of data.rocks)
        colliders.push(box('rock', a, b, r * 0.81, r * 0.81, y - 0.6, r * 0.9 + 0.6))
    }
    s.collisionChunks.set(key, { colliders })
    s.collisionRevision++
  }
  // Only transitioning meshes get a private material. Never fade shared neighbours.
  restoreMaterial(m) {
    if (!m.userData.shared) return
    const pool = this.fadePool.get(m.userData.shared)
    if (pool && pool.length < 8) pool.push(m.material)
    else m.material.dispose()
    m.material = m.userData.shared
    delete m.userData.shared
  }
  fade(m, opacity) {
    if (opacity >= 1) return this.restoreMaterial(m)
    if (!m.userData.shared) {
      const source = m.material
      m.userData.shared = source
      if (!this.fadePool.has(source)) this.fadePool.set(source, [])
      m.material = this.fadePool.get(source).pop() ?? source.clone()
      // The surface view installs its fog hook on every new material once.
      m.material.transparent = true
      m.material.depthWrite = false
    }
    m.material.color.copy(m.userData.shared.color)
    if (m.material.emissive) m.material.emissive.copy(m.userData.shared.emissive)
    m.material.opacity = opacity
  }
  paint(g, t, leaving = false) {
    const options = this.stream.animations
    g.position.y = t < 1 && (leaving || options.loading) ? -0.65 * (1-t)**2 : 0
    this.fade(g.children[0], options.fade ? t : 1)
  }
  paintTrees(g, t) {
    for (const m of g.children) if (m.userData.tree) this.fade(m, t)
  }
  animateChunks(dt) {
    const options = this.stream.animations
    for (const g of this.chunks.values()) {
      const d = g.userData
      if (d.enter < 1) {
        d.enter = Math.min(1, d.enter + dt / .28)
        this.paint(g, d.enter)
      }
      if (d.treeBlend < 1) {
        d.treeBlend = options.trees ? Math.min(1,d.treeBlend + dt / .22) : 1
        this.paintTrees(g, d.treeBlend)
      }
    }
    for (const [key, g] of this.exiting) {
      g.userData.exit -= dt / .22
      if (!options.unloading || g.userData.exit <= 0 || this.wanted.has(key)) {
        this.free(g)
        this.exiting.delete(key)
      } else this.paint(g, g.userData.exit, true)
    }
  }
  refreshTrees() {
    this.stream.treeCache = Array.from(this.chunks.values()).flatMap((g) => g.userData.trees)
  }
  free(g) {
    g.removeFromParent()
    for (const m of g.children) {
      this.restoreMaterial(m)
      if (m.isInstancedMesh) m.dispose()
      else m.geometry.dispose()
    }
  }
  drop(key, retiring = false) {
    const g = this.chunks.get(key)
    if (!g) return
    if (retiring && this.animate && this.stream.animations.unloading && this.exiting.size < 18) {
      g.userData.exit = g.userData.enter ?? 1
      this.exiting.set(key, g)
    } else this.free(g)
    this.chunks.delete(key)
    this.stream.collisionChunks.delete(key)
    this.stream.collisionRevision++
  }
  get progress() {
    let done = this.siteReady ? 1 : 0
    for (const [k, id] of this.wanted) if (this.chunks.get(k)?.name === id) done++
    return this.wanted.size ? done / (1 + this.wanted.size) : 0
  }
  update(pos, quality, mobile, dt) {
    const s = this.stream,
      cx = Math.round(pos.x / SIZE),
      cz = Math.round(pos.z / SIZE)
    s.viewStreaming = true
    s.body = this.body
    this.centerX = cx
    this.centerZ = cz
    this.animate = dt > 0 && this.siteReady
    const cap = graphicsPolicy(quality).terrainRadius
    if (this.cap !== cap || this.manual !== s.radius) {
      this.cap = cap
      this.manual = s.radius
      this.radius = cap
      this.slow = 0
    }
    if (s.radius == null && dt > 0) {
      this.slow = dt > .041 ? Math.max(0,this.slow) + dt : dt < .025 ? Math.min(0,this.slow) - dt : 0
      if (this.slow > 2) {
        this.radius = Math.max(1, Math.min(cap, this.radius) - 1)
        this.slow = 0
      }
      if (this.slow < -5) {
        this.radius = Math.min(cap, this.radius + 1)
        this.slow = 0
      }
    }
    const radius = s.radius ?? Math.min(cap, this.radius)
    const lightLOD = mobile || quality === "Low"
    if (s.grassAmount !== this.density) {
      this.density = s.grassAmount
      for (const g of this.chunks.values())
        for (const m of g.children)
          if (m.userData.blades) m.count = Math.round(m.userData.blades * this.density / 100)
    }
    const style = [s.decorations, this.session.prospecting?.economy?.treeRevision].join('/')
    const key = [cx, cz, radius, lightLOD, style].join()
    if (key !== this.key) {
      if (style !== this.style) {
        // Retain the heightfield and its collision surface during settings changes.
        for (const g of this.chunks.values()) this.decorate(g)
      }
      this.style = style
      this.key = key
      this.wanted.clear()
      this.queue = []
      for (let i = -radius; i <= radius; i++)
        for (let j = -radius; j <= radius; j++) {
          const x = cx + i,
            z = cz + j,
            d = Math.hypot(i, j),
            step = d < (lightLOD ? 1.1 : 1.5) ? 2 : 4,
            k = x + ',' + z,
            id = k + '/' + step
          this.wanted.set(k, id)
          if (this.chunks.get(k)?.name !== id && this.job?.id !== id)
            this.queue.push({ x, z, key: k, id, d, step })
        }
      this.queue.sort((a, b) => a.d - b.d)
      for (const k of this.chunks.keys()) if (!this.wanted.has(k)) this.drop(k, true)
      this.refreshTrees()
    }
    this.animateChunks(dt)
    this.pump()
    s.loadingVisible = this.progress < 1
    this.session.terrainRadius = radius
    const weather = this.session.orbitLight || this.session.earthEnvironment
    if (this.pools) {
      const darkness = 1 - (weather?.day ?? 0.35)
      this.pools.visible = darkness > 0.04
      this.pools.material.uniforms.strength.value = darkness * 0.56
    }
    if (this.clouds) {
      this.windTime = (this.windTime || 0) + dt * 1000 * (1 + (weather?.wind || 0) * 0.6)
      this.clouds(
        pos.x,
        pos.z,
        this.windTime,
        pos.y > 1200 || pos.y < SEA - 1.7,
        weather,
        mobile || quality === 'Low',
      )
    }
    if (weather && this.mat.color) {
      const snow = (.12 + .88 * (weather.day ?? 1)) * Math.min(0.68, (weather.snow || 0) * 0.5 + (weather.snowCover || 0) * 0.38)
      const wet = 1 - Math.min(0.32, (weather.wetness || 0) * 0.22 + (weather.rain || 0) * 0.13)
      this.mat.color.setRGB(0.83 * wet, 0.91 * wet, 0.78 * wet)
      this.mat.emissive.setRGB(0.32 * snow, 0.37 * snow, 0.42 * snow)
    }
    s.distant.update(this.body, pos, { incremental: mobile })
    if (this.water) {
      this.clock += dt
      this.water.position.set(cx * SIZE, SEA, cz * SIZE)
      const u = this.water.material.uniforms
      u.limit.value = Math.min(510, radius * 91)
      fitLiquid(this.water, u.limit.value)
      u.clock.value = this.clock
      u.daylight.value = weather?.day ?? 1
      if(weather?.sun)u.sunDirection.value.copy(weather.sun)
      u.wind.value = (this.P.methane ? 0.52 : 1) + 0.55 * (this.session.earthEnvironment?.wind || 0)
    }
  }
  dispose() {
    this.dead = true
    this.worker?.terminate()
    for (const g of this.exiting.values()) this.free(g)
    this.exiting.clear()
    for (const key of this.chunks.keys()) this.drop(key)
    for (const pair of this.parts) for (const part of pair) part.dispose()
    for (const pool of this.fadePool.values()) for (const mat of pool) mat.dispose()
    this.fadePool.clear()
    this.mat.dispose()
    dispose(this.root)
    this.cache.clear()
    this.session.baseColliders = []
    this.session.baseModel = null
    this.session.baseRevision = (this.session.baseRevision || 0) + 1
  }
}
