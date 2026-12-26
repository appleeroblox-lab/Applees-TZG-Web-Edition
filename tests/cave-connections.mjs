import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {earth,bodies} from '../public/catalog.js';
import {chambers,bank,link,chamberFloor,routeFloor} from '../public/lift-paths.js';
import {floorAt,branchAt,center} from '../public/cave-layout.js';
import {CaveView} from '../public/cave-view.js';
import {MapRaster,caveMapActive} from '../public/minimap.js';
import {walkingHeight} from '../public/surface-collision.js';
for(const body of [earth,bodies.find(b=>b.name==='Moon')]){
 const view=new CaveView(new T.Scene());
 for(const r of chambers(body)){
  const h=floorAt(r.at,body);
  assert(Math.abs(h+r.d)<.5,[body.id,r.d,h]);
  const pos=new T.Vector3(center(r.at),h,r.z);
  view.update(body,{pos,onFoot:true,inCave:true});
  view.group.updateMatrixWorld(true);
  const meshes=[...view.sections.values(),...view.links.values(),view.rooms.get(r.d)];
  const path=[];
  for(let x=r.x+3;x<r.x+r.span-.5;x+=.5)path.push({x,y:chamberFloor(body,x,-r.d,r.z),z:r.z});
  for(const row of link(body,r).rows)path.push({...row,y:routeFloor(body,row.x,-r.d,row.z)??row.y});
  path.push({x:pos.x,y:h,z:r.z});
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],v=new T.Vector3().subVectors(b,a);
   for(const height of [.5,1.65]){
    const ray=new T.Raycaster(new T.Vector3(a.x,a.y+height,a.z),v.clone().normalize(),0,v.length());
    assert(!ray.intersectObjects(meshes).length,'wall across '+[body.id,r.d,i]);
   }
  }
  for(let t=r.at-36;t<=r.at+36;t++)for(let x=r.x-34;x<bank(t)-1;x+=.5){
   if(!branchAt(x,t))continue;
   assert(chamberFloor(body,x,-r.d,16-t)==null&&routeFloor(body,x,-r.d,16-t)==null,'overlap '+[body.id,r.d,t,x]);
  }
 }
}
const crew={pos:{x:0,y:-10,z:0},onFoot:true,inCave:true};
assert(!caveMapActive(crew));crew.pos.y=-10.01;assert(caveMapActive(crew));crew.inCave=false;assert(!caveMapActive(crew));
let labels=0;
const ctx=new Proxy({fillText(t){if(t==='Cave')labels++}},{get:(o,k)=>o[k]||(()=>{})});
const canvas={width:256,height:256,getContext:()=>ctx};
const map=new MapRaster(canvas,{createElement:()=>canvas});
for(const mode of [false,true,true,false])map.draw(earth,{},crew.pos,48,crew.pos,new T.Quaternion(),mode);
assert.equal(labels,2);assert.equal(map.terrainPaints,3);
const p=new Float32Array(49*49*3);
p[4]=2;p[148]=4;p[151]=10;
const surface={stream:{drift:{chunks:new Map([['0,0',{userData:{job:{step:2},data:{p}}}]])}}};
assert.equal(walkingHeight(surface,-47.5,-47.5),1.5);
assert.equal(walkingHeight(surface,-46.5,-46.5),6.5);
console.log('PASS portal rays, branch clearance, map transitions and terrain triangles');
import {SurfaceStream} from '../public/surface-streaming.js';
import {SurfaceCollisions} from '../public/surface-collision.js';
import {selectBody} from '../public/drift/state.js';
import {build} from '../public/drift/land.js';
import fs from 'node:fs';
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const session={body:earth,pos:new T.Vector3(),drift:selectBody(earth)};
const stream=new SurfaceStream({session,scene:new T.Scene()});
stream.update(session.pos,'Low',{mobile:true});
const world=stream.drift;
await world.site;
const collisions=new SurfaceCollisions(session);
for(const step of [4,2,4]){
 const data=build(3,2,step,world.P);
 world.mount({x:3,z:2,step,key:'3,2',id:'3,2/'+step},data);
 const rocks=stream.collisionChunks.get('3,2').colliders.filter(b=>b.kind==='rock');
 assert(rocks.length>0&&rocks.length===data.rocks.length);
 const [x,y,z]=data.rocks[0];
 assert(collisions.query(x,z,x,z).has(rocks[0]));
}
console.log('PASS collision boxes retained across detail changes');
