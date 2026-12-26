import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {bodies} from '../public/catalog.js';
import {Flight} from '../public/flight.js';
import {SurfaceSession} from '../public/surface.js';
import {PlanetTransition} from '../public/planet-transition.js';
import {height,SEA} from '../public/drift/land.js';
import {ShipFlightEffects} from '../public/ship-flight-effects.js';
import {globeHeight,PLANET_VIEW_RADIUS} from '../public/atmospheric-flight.js';
const originalLoad=T.TextureLoader.prototype.load;
const documentBefore=globalThis.document,workerBefore=globalThis.Worker;
const tiles=[];
globalThis.Worker=class {postMessage(job){tiles.push(job)}terminate(){}};
try {
 globalThis.document={createElementNS(){}};
 T.TextureLoader.prototype.load=function(url,ready){
  const texture=new T.Texture();
  queueMicrotask(()=>ready(texture));
  return texture;
 };
 for(const name of ['Earth','Moon','Mars','Titan','Hourglass']){
  const body=bodies.find(b=>b.name===name);
  const s=new SurfaceSession(new Flight(bodies));
  s.enter(body,true);
  s.drift??={};
  body.mesh=new T.Mesh(new T.SphereGeometry(body.r),new T.MeshStandardMaterial());
  const scene=new T.Scene(),ship=new T.Group(),peer=new T.Group(),ground=new T.Group();
  peer.userData.mode='ship';
  scene.add(ship,peer,ground);
  scene.fog=new T.Fog(0xaabbcc,45,200);
  const minerals=new T.Group(),originalCloud=new T.Mesh(),root=new T.Group(),group=new T.Group(),puffs=new T.Group(),chunk=new T.Group();
  originalCloud.material.userData.terrainCloud=true;
  puffs.userData.clouds=true;
  scene.add(group,minerals);minerals.add(originalCloud);group.add(root);root.add(puffs,chunk);
  s.stream={group,drift:{root,clouds:true}};
  const fx=new ShipFlightEffects({ship,model:new T.Group()},new T.Scene());
  scene.add(fx.trails);fx.trails.visible=true;
  const tr=new PlanetTransition({session:s,scene,minerals,quality:'Low',mobile:true,celestial:{bodies}});
  const step=h=>{s.pos.y=s.floor+h;tr.update({ship},1/30)};
  const start=name==='Moon'?2000:4000;
  assert.equal(globeHeight(body),start);
  assert.equal(s.exitHeight,start+2000);
  step(55);await Promise.resolve();
  for(let i=0;i<22;i++)step(130);
  const l=tr.landscape;
  assert(!l.group.visible&&ground.visible);
  let switches=0;
  const tick=h=>{
   const before=tr.cover.mode;
   step(h);
   if(before!==tr.cover.mode){assert.equal(tr.cover.opacity,1);switches++}
   assert.equal([l.group,ground,tr.globe].filter(o=>o.visible).length,1,'exactly one terrain at every frame');
  };
  assert.equal(l.group.children.length,1,'no replacement cloud sheet');
  assert(l.group.renderOrder<fx.trails.renderOrder && l.group.renderOrder<fx.plume.group.renderOrder);
  const {position}=l.land.geometry.attributes;
  for(let i=0;i<position.count;i+=17){
   const y=height(position.getX(i),position.getZ(i),s.drift);
   assert(Math.abs(position.getY(i)-(s.drift.wet?Math.max(SEA,y):y))<.001);
  }
  if(name==='Hourglass'){
   const {data,width}=l.u.shore.value.image;
   for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const x=-144+2*i+1,z=-138+2*j+1;
    assert.equal(data[j*width+i]>=128,height(x,z,s.drift)>=SEA);
   }
   assert(data[64*width+64]>128&&data[0]<128);
  }
  assert(l.group.children.reduce((a,m)=>a+m.geometry.index.count/3,0)<5100);
  for(const h of [500,1000,start-1,start,start+250,start,start-101,500]){
   for(let i=0;i<30;i++)tick(h);
   assert.equal(tr.cover.mode,h>=start?'orbit':'flight');
   assert.equal(tr.cover.opacity,0);
   assert.equal(tr.globe.visible,h>=start);
   assert.equal(l.group.visible,h<start);assert(!ground.visible&&ship.visible&&peer.visible);
   assert.equal(l.land.material.uniforms.blend.value,1);
   assert(group.visible&&root.visible&&minerals.visible&&puffs.visible===(h<start)&&originalCloud.visible===(h<start));
   assert(!chunk.visible&&fx.trails.visible);
   if(l.u.air.value)assert(l.u.fogTint.value.equals(scene.fog.color));
  }
  if(l.worker){
   const reply=job=>l.worker.onmessage({data:{...job,rgba:new Uint8Array(job.size**2*4)}});
   const old=tiles.at(-1);
   reply(old);
   assert.equal(l.u.tile.value.z,old.extent);
   s.pos.x=3000;tick(500);
   assert.notEqual(tiles.at(-1),old,'request before losing detail');
   const late=tiles.at(-1);
   s.pos.x=91000;s.pos.z=-73000;tick(500);
   reply(late);tick(500);
   const newest=tiles.at(-1);
   assert(Math.abs(newest.cx-s.pos.x)<=1024&&Math.abs(newest.cz-s.pos.z)<=1024);
   reply(newest);
   assert.equal(l.u.tile.value.x,newest.cx);
   assert(l.group.position.distanceTo(new T.Vector3(s.pos.x,0,s.pos.z))<460);
   assert.equal(l.land.geometry.attributes.position.getY(0),Math.fround(s.drift.wet?Math.max(SEA,height(l.group.position.x,l.group.position.z,s.drift)):height(l.group.position.x,l.group.position.z,s.drift)));
  }
  for(let i=0;i<30;i++)tick(start+1850);
  assert(!l.group.visible&&tr.surface.visible);
  assert(Math.abs(tr.globe.scale.x*body.r-PLANET_VIEW_RADIUS)<.01,'original globe scale');
  for(let i=0;i<30;i++)tick(0);assert(switches>=5);assert(chunk.visible&&ground.visible&&!l.group.visible);
  tr.reset();assert(!scene.children.includes(l.group));
  delete body.mesh;
 }
 console.log('PASS mobile mesh budget, atmospheric and airless bodies, peer visibility, reversible atmospheric and airless handoffs and disposal');
} finally {
 globalThis.Worker=workerBefore;
 T.TextureLoader.prototype.load=originalLoad;
 globalThis.document=documentBefore;
}
