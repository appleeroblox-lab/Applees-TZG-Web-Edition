import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/vendor/three.module.js';
import {bodies,earth} from '../public/catalog.js';
import {createProtoBodies} from '../public/proto-data.js';
import {readPose} from '../public/multiplayer-network.js';
import {motionIssue} from '../public/singularity-motion.js';
import {height,profile} from '../public/drift/land.js';
import {Crew} from '../public/crew.js';
import {SurfaceCollisions} from '../public/surface-collision.js';
import {Economy,minerals,MINERALS,TREE_LOG,SNOW_BALL,TRADER} from '../public/economy.js';
import {CaveView,tunnel} from '../public/cave-view.js';
import {depthLimit,strata,branches,passage,branchX,branchAt,allowed,layers,core,entrance,center,distanceAt,length,outside,floorAt,signedAltitude} from '../public/cave-layout.js';
import {altitudeMeter} from '../public/altitude-meter.js';
import {decodeResource} from '../public/resource-models.js';
import {exitHeight} from '../public/surface.js';

const seen=new Set();
const all=[...bodies,...createProtoBodies(bodies)];
for(const body of all){
 if(body.solid&&body.landable!==false){
  assert.equal(height(entrance.x,entrance.z,profile(body)),0);
 }
 const nodes=minerals(body);
 assert.equal(nodes.length,body.solid?72:0);
 assert.deepEqual(nodes,minerals(body));
 if(body.solid)for(const gem of ['diamond','emerald']){
  assert(nodes.some(n=>n.type===gem&&n.rarity==='EPIC'&&
   Math.abs(n.pos.x-center(distanceAt(n.pos.z)))<2),body.name+' missing '+gem);
 }
 for(const [i,n] of nodes.entries()){
  assert.equal(n.id,body.id+'@'+i);
  const t=distanceAt(n.pos.z),depth=-floorAt(t);
  assert(Math.abs(n.pos.y-n.radius*.48-floorAt(t,body))<.001);
  assert(n.pos.y<0&&depth<=core&&!outside(n.pos.x,n.pos.z));
  assert(layers.find(l=>l.end>=depth).rarities.includes(n.rarity));
  assert(allowed(n.type,n.zone));
  seen.add(n.type);
 }
}
assert.equal(seen.size,48);
for(const def of [...MINERALS,TREE_LOG,SNOW_BALL]){
 const bytes=await readFile(new URL('../public/models/resources/'+def.id+'.glb',import.meta.url));
 const model=await decodeResource(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),blob=>{
  assert(blob.size>0);
  return new T.Texture();
 });
 const size=new T.Box3().setFromObject(model).getSize(new T.Vector3());
 assert(Math.abs(Math.max(...size.toArray())-1)<1e-5);
}
assert.equal(exitHeight(earth),4000);
for(const [h,w] of [[-300,0],[-150,25],[0,50],[2000,75],[4000,100]])assert.equal(altitudeMeter(h,4000).width,w);
assert.equal(altitudeMeter(0,4000).color,'rgb(37,223,103)');
const surface={body:earth,active:true,drift:{wet:true},pos:new T.Vector3()};
const crew=new Crew(surface),economy=new Economy(bodies);
new SurfaceCollisions(surface);
crew.onFoot=true;
crew.pos.set(entrance.x,0,entrance.z+2);
for(let i=0;i<35;i++){
 const before=crew.pos.clone();
 crew.step(1/60,{z:1});
 assert(crew.pos.distanceTo(before)<.09);
}
assert(crew.inCave);
const scene=new T.Scene(),view=new CaveView(scene);
view.update(earth,crew);
for(const i of [0,1,2,Math.floor(length/48)]){
 const mesh=tunnel(earth,i);
 const {position,uv}=mesh.attributes;
 assert.equal(uv.count,position.count);
 assert(uv.array.every(Number.isFinite));
 assert(Math.max(...mesh.index.array)<position.count);
 assert.equal(mesh.groups.length,0);
 mesh.dispose();
}
assert.equal(core,300);
const airless=bodies.find(body=>body.name==='Moon');
assert.equal(depthLimit(airless),200);
assert.equal(altitudeMeter(-100,4500,depthLimit(airless)).width,25);
assert.deepEqual([20,105,160,190].map(d=>strata(airless,d)),['stone','slate','iron','magma']);
assert.deepEqual([50,130,195,255].map(d=>strata(earth,d)),['stone','slate','fractured','magma']);
for(const body of [earth,airless]){
 assert.equal(floorAt(length,body),-depthLimit(body));
 for(const b of branches){
  const section=new T.Mesh(tunnel(body,Math.floor(b.at/48)),new T.MeshBasicMaterial({side:T.DoubleSide}));
  for(let d=1;d<b.len-1;d+=2){
   const t=passage(b,d).mid,x=branchX(b,d,t),z=entrance.z-t,y=floorAt(t,body);
   assert(branchAt(x,t)&&!outside(x,z));
   const hit=new T.Raycaster(new T.Vector3(x,y+1,z),new T.Vector3(0,-1,0)).intersectObject(section)[0];
   assert(hit&&Math.abs(hit.point.y-y)<.06);
  }
  section.geometry.dispose();
  section.material.dispose();
 }
}
assert(floorAt(126)>floorAt(94));
const sun=new T.DirectionalLight(),torch=new T.PointLight();
scene.add(sun,torch);
const probe={onFoot:true,inCave:true,pos:new T.Vector3(center(266),floorAt(266),entrance.z-266)};
for(const name of ['Moon','Mars','Titan','Earth']){
 view.update(bodies.find(body=>body.name===name),probe);
 assert.equal(view.lakes.visible,name==='Earth');
}
view.render(()=>{
 assert(sun.intensity<.02);
 assert(view.fill.intensity>.4);
 assert.equal(torch.intensity,1);
});
assert.equal(sun.intensity,1);
assert.equal(view.fill.intensity,0);
scene.remove(sun,torch);
view.update(earth,crew);
const first=minerals(earth)[0];
assert(!economy.hit(first.id,earth,new T.Vector3(0,1,0),true).ok);
let mined=false,previous=null,now=0;
for(const dir of [1,-1]){
 for(let i=0;i<65000;i++){
  const t=distanceAt(crew.pos.z);
  if(dir===1&&t>=length)break;
  if(!crew.inCave)break;
  const target=center(t+dir*.13);
  const before=crew.pos.clone();
  crew.step(1/60,{x:(target-crew.pos.x)/.13,z:dir,boost:true});
  assert(crew.pos.distanceTo(before)<.17);
  assert(!crew.swimming);
  if(i%6===0){
   const pose=readPose([now,'body:Earth',crew.pos.toArray(),[0,0,0,1],'foot','run',{held:'iron'}]);
   assert.deepEqual(pose.pos,crew.pos.toArray());
   assert.equal(pose.held,'iron');
   assert.equal(motionIssue(previous,pose,now),null);
   previous={...pose,time:now};
   now+=100;
  }
  if(i%600===0){
   view.update(earth,crew);
   assert(view.sections.size<=5);
  }
  if(!mined&&crew.eye().distanceTo(first.pos)<5){
   for(let j=0;j<60&&!mined;j++){
    economy.cooldown=0;
    const result=economy.hit(first.id,earth,crew.eye(),true);
    assert(result.ok);
    mined=result.collected;
   }
   assert(mined);
  }
 }
 if(dir===1)assert.equal(signedAltitude(surface,crew),-core);
}
assert(!crew.inCave&&mined);
view.update(earth,crew);
assert.deepEqual([...view.sections.keys()].sort(),[0,1,2]);
crew.pos.copy(TRADER);
assert(economy.sell([...economy.inventory.keys()],surface,crew).ok);
assert.equal(economy.inventory.size,0);
console.log('PASS: catalog and proto bodies, multiplayer poses, 50 GLBs, deterministic deposits, HUD, entrance to core and back, mining and sale');

// Check the mesh, independent of the movement code. Both grid sizes must
// leave the throat open and keep the surrounding shelf intact.
const {build}=await import('../public/drift/land.js');
const {addTerrainDetail,terrainMaterial,terrainDetailTexture}=await import('../public/terrain-detail.js');
const stone=new T.MeshBasicMaterial({side:T.DoubleSide});
const ramp=new T.Mesh(tunnel(earth,0),stone);
const ray=new T.Raycaster();
const down=new T.Vector3(0,-1,0);
for(const step of [2,4]){
 const field={...profile(earth),caveTerrain:true,ground:[.17,.49,.054],accent:[.29,.3,.28],sand:[.8,.65,.35]};
 const {p,i}=build(0,0,step,field);
 const uncut=build(0,0,step,{...field,caveTerrain:false});
 assert.equal(uncut.i.length-i.length,(8*16+4*4)*6/(step*step));
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(p,3));
 geo.setIndex(new T.BufferAttribute(i,1));
 const terrain=new T.Mesh(geo,stone);
 for(const t of [.25,2,4,8,12,15.75]){
  const z=entrance.z-t;
  ray.set(new T.Vector3(entrance.x,1,z),down);
  assert.equal(ray.intersectObject(terrain).length,0);
  ray.set(new T.Vector3(center(t),floorAt(t)+1,z),down);
  assert(Math.abs(ray.intersectObject(ramp)[0].distance-1)<.001);
  ray.set(new T.Vector3(entrance.x+7,1,z),down);
  assert.equal(ray.intersectObject(terrain)[0].distance,1);
 }
 addTerrainDetail(geo,earth);
 const weights=geo.attributes.terrainWeights;
 for(let k=0;k<weights.count;k++){
  assert(Math.abs(weights.getX(k)+weights.getY(k)+weights.getZ(k)+weights.getW(k)-1)<1e-6);
 }
}
ray.set(new T.Vector3(entrance.x,1.6,entrance.z+2),new T.Vector3(0,-.48,-1).normalize());
assert(!ray.intersectObject(ramp).some(h=>h.distance<18));
for(const name of ['Earth','Mars','Europa','Io']){
 const body=bodies.find(b=>b.name===name);
 const m=terrainMaterial(body,!body.volcanic);
 assert.equal(m.map,terrainDetailTexture());
 const source=T.ShaderLib[body.volcanic?'standard':'lambert'];
 const shader={uniforms:{},vertexShader:source.vertexShader,fragmentShader:source.fragmentShader};
 m.onBeforeCompile(shader);
 assert.equal(shader.fragmentShader.match(/texture2D\(map,/g)?.length,1);
}
console.log('PASS: walk-through opening, both mesh resolutions, ramp contact, shared biome texture and one terrain sample');

// A top-down ray must reach the actual ramp, not an arch above it.
for(const t of [1,4,8,12,15.9]){
 ray.set(new T.Vector3(entrance.x,12,entrance.z-t),down);
 const firstHit=ray.intersectObject(ramp)[0];
 assert(Math.abs(firstHit.point.y-floorAt(t))<.001);
}
for(const side of [-1,1]){
 const world={body:earth,active:true,drift:{wet:true},pos:new T.Vector3()};
 const player=new Crew(world);
 player.onFoot=true;
 player.pos.set(entrance.x+side*5,0,entrance.z-10);
 for(let i=0;i<180;i++){
  const y=player.pos.y;
  player.step(1/60,{x:i<70?-side:0});
  assert(Math.abs(y-player.pos.y)<.2,'no position snap at rim');
  assert(!player.swimming);
 }
 assert(player.inCave);
 assert.equal(player.pos.y,floorAt(10));
}
console.log('PASS: open sky over ramp, gravity-driven entry from either side');
