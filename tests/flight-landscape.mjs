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
const documentBefore=globalThis.document;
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
  for(let i=0;i<22;i++)step(250);
  const l=tr.landscape;
  assert(l.group.visible&&ground.visible);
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
   for(let i=0;i<30;i++)step(h);
   assert.equal(tr.cover.mode,h>=start?'orbit':'ground');
   assert.equal(tr.cover.opacity,0);
   assert.equal(tr.globe.visible,h>=start);
   assert.equal(l.group.visible,h<start);assert(!ground.visible&&ship.visible&&peer.visible);
   assert.equal(l.land.material.uniforms.blend.value,1);
   assert(group.visible&&root.visible&&minerals.visible&&puffs.visible===(h<start)&&originalCloud.visible===(h<start));
   assert(!chunk.visible&&fx.trails.visible);
   if(l.u.air.value)assert(l.u.fogTint.value.equals(scene.fog.color));
  }
  for(let i=0;i<30;i++)step(start+1850);
  assert(!l.group.visible&&tr.surface.visible);
  assert(Math.abs(tr.globe.scale.x*body.r-PLANET_VIEW_RADIUS)<.01,'original globe scale');
  for(let i=0;i<30;i++)step(0);assert(chunk.visible&&ground.visible&&!l.group.visible);
  tr.reset();assert(!scene.children.includes(l.group));
  delete body.mesh;
 }
 console.log('PASS mobile mesh budget, atmospheric and airless bodies, peer visibility, reversible atmospheric and airless handoffs and disposal');
} finally {
 T.TextureLoader.prototype.load=originalLoad;
 globalThis.document=documentBefore;
}
