import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from '../public/vendor/three.module.js'
import { bodies, earth } from '../public/catalog.js'
import { createProtoBodies } from '../public/proto-data.js'
import { build, profile, height } from '../public/drift/land.js'
import { decode } from '../public/drift/models.js'
import { terrain, selectBody, denyJoin, warning } from '../public/drift/state.js'
import { seatPlayers, underwater } from '../public/drift/switch.js'
import { MultiplayerNetwork } from '../public/multiplayer-network.js'
import { SurfaceSession, surfaceHeight } from '../public/surface.js?v=170'
import { Flight } from '../public/flight.js'
import { Crew } from '../public/crew.js'
import { SurfaceCollisions } from '../public/surface-collision.js'
import { SurfaceStream } from '../public/surface-streaming.js'
import { performance } from 'node:perf_hooks'
const all = [...bodies, ...createProtoBodies(bodies)].filter((b) => b.solid && b.landable !== false)
assert.equal(terrain.enabled, false)
const old = surfaceHeight(124, -25)
terrain.enabled = true
globalThis.fetch = async (url) => new Response(fs.readFileSync(url))
const session = new SurfaceSession(new Flight(bodies)),
  crew = new Crew(session),
  collisions = new SurfaceCollisions(session)
const stream = new SurfaceStream({ session, scene: new T.Scene() })
const wet = [],
  samples = []
for (const name of ['earth', 'base']) {
  const mesh = decode(new Uint8Array(fs.readFileSync('public/drift/' + name + '.glb')).buffer)
  console.log(
    name,
    mesh.children.reduce((n, m) => n + m.geometry.index.count / 3, 0),
    'triangles',
  )
}
for (const b of all) {
  session.body = b
  session.drift = selectBody(b)
  stream.update(session.pos, 'Low', { mobile: true })
  const world = stream.drift
  await world.site
  if (world.error) throw world.error
  assert.equal(session.baseModel.children.length, b.name === 'Earth' ? 7 : 6)
  assert.equal(world.pools.count, b.name === "Earth" ? 15 : 6)
  assert.equal(world.fixed.filter(b => b.kind === "Streetlight").length, world.pools.count)
  // Check the exported feet against both LOD grids, not just collider bounds.
  for (const lamp of world.fixed.filter(box => box.kind === 'Streetlight')) {
    const x = (lamp.min.x + lamp.max.x) / 2, z = (lamp.min.z + lamp.max.z) / 2
    const foot = []
    for (const mesh of session.baseModel.children) {
      const a = mesh.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const r = Math.hypot(a.getX(i) - x, a.getZ(i) - z)
        if (Math.abs(r - 0.24) < 0.001 && a.getY(i) < 0.1) foot.push(a.getY(i))
      }
    }
    assert.ok(foot.length >= 8, b.name + ' missing foot ' + [x,z])
    for (const step of [2,4]) {
      for (const u of [Math.floor((x-.24)/step),Math.ceil((x+.24)/step)])
        for (const v of [Math.floor((z-.24)/step),Math.ceil((z+.24)/step)]) {
          const y = height(u*step,v*step,world.P)
          assert.ok(Math.max(...foot) <= y + 0.0001 && y < 0.42, b.name+' floating foot '+[x,z,y])
        }
    }
  }
  if (world.water) {
    const {tint,horizon}=world.water.material.uniforms
    const expected={
      Earth:[[.05,.52,.79],[.51,.76,.92],0x106785],
      Titan:[[.49,.34,.045],[.79,.60,.18],0x514010],
      'Proto Mars':[[.14,.39,.36],[.51,.69,.59],0x184541]
    }[b.name]
    assert.deepEqual(tint.value.toArray(),expected[0])
    assert.deepEqual(horizon.value.toArray(),expected[1])
    const waterScene=new T.Scene()
    const original=waterScene.fog=new T.Fog(0xffffff,1,500)
    const {basinX,basinZ}=session.drift
    const position=new T.Vector3(basinX,-5,basinZ)
    while(position.x<basinX+220 && height(position.x,position.z,session.drift)>=-5)position.x+=4
    assert.ok(height(position.x,position.z,session.drift)<-5)
    underwater({scene:waterScene,session},{position},()=>assert.equal(waterScene.fog.color.getHex(),expected[2],b.name))
    assert.equal(waterScene.fog,original)
    wet.push(b.name)
    const plane = world.water.geometry.parameters
    assert.ok(plane.width / 2 >= world.water.material.uniforms.limit.value + 48)
    assert.equal(plane.width / plane.widthSegments, 12)
    assert.equal(world.water.material.forceSinglePass, true)
  }
  if (world.clouds) {
    const cloud = world.root.children.find(m => m.userData.clouds)
    world.clouds(0, 0, 0, false, {}, true)
    const version = cloud.instanceMatrix.version
    world.clouds(0, 0, 100, false, {}, true)
    assert.equal(cloud.instanceMatrix.version, version)
    assert.ok(cloud.position.x > 0)
    world.clouds(96, 0, 100, false, {}, true)
    assert.ok(cloud.instanceMatrix.version > version)
  }
  const t = performance.now(),
    mesh = build(0, 0, 2, world.P)
  samples.push(performance.now() - t)
  assert.ok(mesh.p.every(Number.isFinite) && mesh.c.every(Number.isFinite), b.id)
  assert.equal(Math.abs(height(0, 0, world.P)), 0)
  const edge = build(1, 0, 4, world.P)
  for (let i = 0; i <= 24; i++) assert.equal(edge.p[i * 25 * 3 + 1], mesh.p[(i * 98 + 48) * 3 + 1])
  if (b.name !== 'Earth') assert.equal(mesh.grass.length, 0)
  stream.clear()
  assert.equal(stream.group.children.length, 0)
  assert.equal(session.baseColliders.length, 0)
}
console.log(
  'Tested',
  all.length,
  'solid landable bodies, liquid on',
  wet,
  'mean gen',
  samples.reduce((a, b) => a + b) / samples.length,
)
assert.deepEqual(wet.sort(), ['Earth', 'Proto Mars', 'Titan'])
session.enter(earth, true)
session.drift = selectBody(earth)
for (let k = 0; k < 40; k++) stream.update(session.pos, 'Low', { mobile: true })
await stream.drift.site
assert.equal(stream.drift.progress, 1)
// Explicit size must survive sustained low frame rates, including mobile.
const update = (n, pos=session.pos, dt=.065) => {
  for (let i=0; i<n; i++) stream.update(pos,'Low',{mobile:true,dt})
}
for (const r of [1,2,3,4,1]) {
  stream.setRadius(r)
  update(100)
  assert.equal(session.terrainRadius,r)
  assert.equal(stream.drift.chunks.size,(2*r+1)**2)
  assert.equal(stream.collisionChunks.size,(2*r+1)**2)
}
const w = stream.drift
const center = w.chunks.get('0,0').children[0]
const grass = () => [...w.chunks.values()].flatMap(g=>g.children).filter(m=>m.userData.blades)
stream.setGrassAmount(0)
update(1)
assert(grass().length && grass().every(m=>m.count===0))
stream.setGrassAmount(100)
update(1)
assert(grass().every(m=>m.count===m.userData.blades))
stream.setDecorations(false)
update(1)
assert([...w.chunks.values()].every(g=>g.children.length===1))
stream.setDecorations(true)
update(1)
assert.equal(w.chunks.get('0,0').children[0],center)
assert(grass().length)
stream.setAnimation('loading',true)
stream.setAnimation('fade',true)
stream.setAnimation('unloading',true)
stream.setRadius(2)
update(1)
const arriving = [...w.chunks.values()].find(g=>g.userData.enter===0)
assert(arriving && arriving.position.y<0 && arriving.children[0].material.opacity===0)
update(25)
assert.equal(arriving.position.y,0)
assert.equal(arriving.children[0].material,w.mat)
stream.setRadius(1)
update(1)
assert(w.exiting.size>0)
stream.setAnimation('unloading',false)
update(1)
assert.equal(w.exiting.size,0)
stream.setAnimation('loading',false)
stream.setAnimation('fade',false)
stream.setAnimation('trees',false)
stream.setRadius(2)
update(20)
assert([...w.chunks.values()].every(g=>g.position.y===0 && g.children[0].material===w.mat))
update(22,new T.Vector3(96,0,0))
assert([...w.chunks.values()].every(g=>g.children.every(m=>!m.userData.shared)))
console.log('PASS manual radius 1–4, persistent collision coverage, decorations, density and transitions')
assert(collisions.blockedCrew(-14, -39, 0))
assert(!collisions.blockedCrew(-114, -38, 0))
assert(collisions.blockedCrew(-119, -38, 0))
assert(collisions.ceiling(-114, -38, 0, 7) < 5)
assert(collisions.safeLanding(124, -25).y > 0)
session.shipRig = { contactHeight: 4.23 }
session.pos.set(124, 36, -25)
session.phase = 'flying'
assert(session.requestLand(true))
for (let i = 0; i < 1800 && session.phase !== 'parked'; i++) session.step(1 / 60, {})
assert.equal(session.phase, 'parked')
assert(surfaceHeight(session.pos.x, session.pos.z) > -1.7)
crew.onFoot = true
crew.pos.set(124, -8, -25)
seatPlayers(session, crew)
assert(crew.pos.y >= -1.7)
const scene = new T.Scene()
scene.fog = new T.Fog(0xffffff, 1, 500)
underwater({ scene, session }, { position: new T.Vector3(124, -5, -25) }, () =>
  assert.equal(scene.fog.far, 29),
)
assert.equal(scene.fog.far, 500)
for (let n = 0; n < 16; n++) {
  for (let k = 0; k < 32; k++) stream.update(new T.Vector3(n * 105, 0, 3), 'Low', { mobile: true })
  assert(stream.drift.cache.size <= 90)
  assert(stream.drift.chunks.size <= 25)
  assert(stream.collisionChunks.size <= 25)
}
assert(denyJoin())
for (const type of ['join', 'quick', 'create']) {
  const net = {
    send() {
      throw Error('Unexpected connection')
    },
    connect() {
      throw Error('Unexpected connection')
    },
  }
  await assert.rejects(
    MultiplayerNetwork.prototype.enter.call(net, type, 'friend-room'),
    (e) => e.message === warning,
  )
  assert.equal(MultiplayerNetwork.prototype.send.call(net, { type }), false)
}
terrain.multiplayer = true
assert.equal(selectBody(earth), null)
assert.equal(terrain.enabled, true)
terrain.enabled = false
terrain.multiplayer = false
selectBody(earth)
assert.equal(surfaceHeight(124, -25), old)
console.log('PASS streaming bounds, GLB, collision, spawn, water, LOD seams and multiplayer restrictions')
stream.clear()
session.enter(bodies.find(b=>b.name==='Moon'),true)
session.drift=null
for(const r of [1,2]){
  stream.setRadius(r)
  stream.update(session.pos,'Low',{mobile:true})
  assert.equal(session.terrainRadius,r)
}
stream.clear()
console.log('PASS original airless ground respects manual size')

// Physics, map and streamed meshes must agree on a bounded sea and dry islands.
const samplesByBody = new Set()
for (const body of all) {
  const field = profile(body)
  const signature = Array.from({length:20},(_,i)=>height(950+i*23,-328+i*17,field).toFixed(3)).join()
  assert(!samplesByBody.has(signature),'repeated mountain profile '+body.name)
  samplesByBody.add(signature)
  assert.equal(signature,Array.from({length:20},(_,i)=>height(950+i*23,-328+i*17,structuredClone(field)).toFixed(3)).join())
  if (!field.wet) continue
  const {basinX:x,basinZ:z}=field
  assert(height(x,z,field)>-2,'island above sea level')
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16
    const along=r=>height(x+Math.cos(a)*r,z+Math.sin(a)*r,field)
    assert([42,50,58,66,74,82,90].some(r=>along(r)<-2),'island separated by water')
    assert(along(1100)>-2 && along(50000)>-2,'land beyond sea')
  }
}
console.log('PASS unique repeatable relief across all bodies and bounded seas with islands')
