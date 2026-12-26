import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {bodies} from '../public/catalog.js';
import {Flight} from '../public/flight.js';
import {SurfaceSession} from '../public/surface.js';
import {PlanetTransition} from '../public/planet-transition.js';
import {globeHeight} from '../public/atmospheric-flight.js';
const originalLoad=T.TextureLoader.prototype.load;
const documentBefore=globalThis.document;
try {
 globalThis.document={createElementNS(){}};
 T.TextureLoader.prototype.load=function(url,ready){
  const texture=new T.Texture();
  queueMicrotask(()=>ready(texture));
  return texture;
 };
 for(const name of ['Earth','Moon','Mars','Titan']){
  const body=bodies.find(b=>b.name===name);
  const s=new SurfaceSession(new Flight(bodies));
  s.enter(body,true);
  s.drift??={};
  body.mesh=new T.Mesh(new T.SphereGeometry(body.r),new T.MeshStandardMaterial());
  const scene=new T.Scene(),ship=new T.Group(),peer=new T.Group(),ground=new T.Group();
  peer.userData.mode='ship';
  scene.add(ship,peer,ground);
  scene.fog=new T.Fog(0xaabbcc,45,200);
  const tr=new PlanetTransition({session:s,scene,quality:'Low',mobile:true,celestial:{bodies}});
  const step=h=>{s.pos.y=s.floor+h;tr.update({ship},1/30)};
  assert.equal(globeHeight(body),3000);
  step(55);await Promise.resolve();
  for(let i=0;i<22;i++)step(250);
  const l=tr.landscape;
  assert(l.group.visible&&ground.visible);
  assert.equal(!!l.cloud,name!=='Moon');
  assert(l.group.children.reduce((a,m)=>a+m.geometry.index.count/3,0)<5100);
  for(const h of [500,1000,2000,2999,3000,3450,3000,2999,500]){
   step(h);
   assert.equal(tr.cover.mode,h>=3000?'orbit':'ground');
   assert.equal(tr.cover.opacity,0);
   assert.equal(tr.globe.visible,h>=3000);
   assert(l.group.visible&&!ground.visible&&ship.visible&&peer.visible);
   assert.equal(l.land.material.uniforms.blend.value,h<=3000?1:.5);
   if(l.cloud)assert(l.u.fogTint.value.equals(scene.fog.color));
  }
  step(0);assert(ground.visible&&!l.group.visible);
  tr.reset();assert(!scene.children.includes(l.group));
  delete body.mesh;
 }
 console.log('PASS mobile mesh budget, atmospheric and airless bodies, peer visibility, reversible 3000 m handoff and disposal');
} finally {
 T.TextureLoader.prototype.load=originalLoad;
 globalThis.document=documentBefore;
}
