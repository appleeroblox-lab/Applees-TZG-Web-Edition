import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/vendor/three.module.js';
import {Crew} from '../public/crew.js';
import {createProtoBodies} from '../public/proto-data.js';
import {earth,bodies} from '../public/catalog.js';
import {SurfaceCollisions} from '../public/surface-collision.js';
import {MiningLift} from '../public/mining-lift.js';
import {decodeLift} from '../public/lift-model.js';
import {X,Z,position,idle} from '../public/lift-motion.js';
import {chambers,chamberFloor,link,bank} from '../public/lift-paths.js';
import {depthLimit,center,floorAt} from '../public/cave-layout.js';
import {Lobby,MultiplayerLobby} from '../multiplayer/worker.mjs';
import {Economy} from '../public/economy.js';
import {CaveView} from '../public/cave-view.js';
import limits from '../multiplayer/lift-depths.mjs';
const buffer=await readFile(new URL('../public/models/TZG-Mining-Elevator.glb',import.meta.url));
const template=await decodeLift(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length),()=>({}));
function fixture(body,x=X){
 const s={active:true,body,pos:new T.Vector3()},c=new Crew(s);new SurfaceCollisions(s);
 c.onFoot=true;c.pos.set(x,0,Z);c.previousPos.copy(c.pos);
 const lift=Object.assign(Object.create(MiningLift.prototype),{crew:c,scene:new T.Scene(),template,sound(){},panel(info){this.prompt=info},solo:new Map(),clock:0,trip:idle()});
 c.lift=lift;lift.update(0,null,false);
 return {c,lift};
}
const worlds=[...bodies,...createProtoBodies(bodies)].filter(b=>b.solid&&b.landable!==false);
const catalog=new Economy(worlds);
let stops=0;
for(const body of worlds){
 const limit=depthLimit(body);
 assert.equal(limits['body:'+body.id],limit);
 const nodes=catalog.nodes(body);
 assert.equal(chambers(body).length,limit/50);
 for(const r of chambers(body)){
  const route=link(body,r).rows;
  const distance=5.6+Math.hypot(2.6,r.span-3)+route.at(-1).s;
  assert(Math.abs(distance-(limit===200?25:50))<1);
  assert.equal(nodes.filter(n=>n.level===r.d&&n.passage).length,3);
  assert(Math.abs(route.at(-1).z-(16-r.at))<1e-6);
  stops++;
 }
}
console.log('PASS',worlds.length,'landable bodies,',stops,'stops');
for(const body of [earth,bodies.find(b=>b.id==='Moon')]){
 const {c,lift}=fixture(body);
 const landscape=new T.Group(),avatar=new T.Group(),peer=new T.Group();
 peer.userData.mode='foot';
 lift.scene.add(landscape,avatar,peer);
 assert.equal(limits['body:'+body.id],depthLimit(body));
 function walk(axis,to){
  const direction=Math.sign(to-c.pos[axis]);
  while(Math.abs(to-c.pos[axis])>.0001){
   const start=c.pos[axis],y=c.pos.y;
   c.step(Math.min(1/60,Math.abs(to-start)/8),{[axis]:axis==='z'?-direction:direction,boost:true});
   assert(Math.abs(start-c.pos[axis])>1e-7,'blocked '+c.pos.toArray()+' to '+to);
   assert(Math.abs(c.pos.y-y)<.6,'floor gap '+c.pos.toArray());
  }
 }
 function ride(d,call=false){
  lift.request(d,call);let last=c.pos.y;
  for(let i=0;i<2100;i++){
   lift.update(1/60,null,false);c.step(1/60,{});
   assert(Math.abs(last-c.pos.y)<.3);last=c.pos.y;
   if(!call)assert(Math.abs(c.pos.y+lift.depth)<1e-6);
   if(!call){
    view.update(body,c);
    assert.equal(view.group.visible,!lift.moving);
    assert.equal(lift.view.car.getObjectByName('Car shutter').visible,lift.moving);
    if(lift.moving){
     assert(!view.rim?.visible);
     lift.renderCabin(avatar,()=>{
      assert(!landscape.visible&&avatar.visible&&peer.visible&&lift.view.root.visible);
     });
     assert(landscape.visible);
     const {x,z}=lift.view.root.position;
     assert(!lift.camera(new T.Vector3(x,c.pos.y+1.5,z)));
     for(const [dx,dy,dz] of [[0,1.5,1.8],[0,1.5,-1.8],[1.9,1,0],[-1.9,1,0],[0,3,0],[0,0,0]])
      assert(lift.camera(new T.Vector3(x+dx,c.pos.y+dy,z+dz)));
    }
   }
   if(!lift.moving)break;
  }
  assert.equal(lift.depth,d);assert.equal(lift.view.car.position.y,.29-d);
 }
 const view=new CaveView(lift.scene),economy=new Economy(bodies);
 for(const r of chambers(body)){
  ride(r.d);const {x:X,z:Z}=r;walk('z',Z+2.6);walk('x',X+3);
  assert.equal(c.inCave,true);
  assert.equal(c.ground(),chamberFloor(body,c.pos.x,c.pos.y,c.pos.z));
  view.update(body,c);assert.equal(view.rooms.get(r.d).visible,true);
  const mesh=view.rooms.get(r.d);
  assert(!mesh.geometry.attributes.position.array.some(Number.isNaN));
  const ray=new T.Raycaster(new T.Vector3(X,2-r.d,Z+3),new T.Vector3(0,0,1),0,40);
  const wall=ray.intersectObject(mesh)[0];
  assert(wall&&wall.distance>10,'landing opens directly into a chamber');
  const ore=economy.nodes(body).filter(n=>n.level===r.d);
  assert.equal(ore.length,12);
  assert.equal(ore.filter(n=>n.passage).length,3);
  assert(ore.filter(n=>n.pos.distanceTo(c.pos.clone().set(X,1-r.d,Z+3))<5).length>=2);
  for(const n of ore.filter(n=>n.passage)){
   const row=link(body,r).rows.reduce((a,b)=>Math.abs(a.x-n.pos.x)<Math.abs(b.x-n.pos.x)?a:b);
   economy.tick(.5);
   assert(economy.hit(n.id,body,new T.Vector3(row.x,row.y+1.6,row.z),true).ok);
  }
  const route=link(body,r).rows;
  const distance=5.6+Math.hypot(2.6,r.span-3)+route.at(-1).s;
  console.log(body.id,r.d,distance.toFixed(1));
  assert(Math.abs(distance-(r.airless?25:50))<1);
  const waypoints=[...route,{x:bank(r.at)+2,z:16-r.at},{x:center(r.at),z:16-r.at}];
  function follow({x,z}){
   for(let n=0;n<350;n++){
    const dx=x-c.pos.x,dz=z-c.pos.z,len=Math.hypot(dx,dz);
    if(len<.015)return;
    const y=c.pos.y;
    c.step(Math.min(1/60,len/8),{x:dx/len,z:-dz/len,boost:true});
    assert(Math.abs(c.pos.y-y)<.5,'vertical gap '+[y,c.pos.y,x,z,r.d]);
   }
   assert.fail('obstruction '+[body.id,r.d,...c.pos.toArray(),x,z]);
  }
  waypoints.forEach(follow);
  assert(Math.abs(c.pos.y-floorAt(r.at,body))<.02);
  waypoints.reverse().forEach(follow);
  follow({x:X+3,z:Z+2.6});
  walk('z',Z+3);walk('x',X);walk('z',Z);
 }
 ride(0);assert(!c.inCave);ride(depthLimit(body));ride(0);walk('z',Z+3);
 lift.solo.clear();lift.trip={...idle(),to:50};lift.update(0,null,false);
 assert(c.blocked(X,Z+1.99));ride(0,true);walk('z',Z);
 console.log('PASS',body.id,'all stages and caverns, calls, gate and deck');
}
const time=Date.now();let now=time;
Date.now=()=>now;
const peers=['a','b','c'].map(id=>({a:{id,name:id,authUntil:time+360000,messages:0},deserializeAttachment(){return this.a},serializeAttachment(a){this.a=a},send(text){this.last=JSON.parse(text)}}));
const server=Object.assign(Object.create(MultiplayerLobby.prototype),{lobby:new Lobby([],{}),ctx:{getWebSockets:()=>peers},quota:()=>true,persist:async()=>{}});
const room=server.lobby.join(peers[0].a,null,time,true);
function join(i){
 server.lobby.join(peers[i].a,room.id,now);
 Object.assign(room.players[i],{location:'body:Earth',anchor:[0,0,0],track:{body:'Earth'}});
}
join(0);join(1);
const group='body:Earth',message=(i,m)=>server.webSocketMessage(peers[i],JSON.stringify({room:room.id,epoch:room.epoch,group,...m}));
const riders=peers.slice(0,2).map((ws,i)=>{
 const {c,lift}=fixture(earth,X+i);
 const network={socket:{readyState:1},self:ws.a.id,send:m=>message(i,m)};
 return {c,lift,tick(){
  network.snapshot=server.stateFor(network.self);network.room=network.snapshot.room;
  lift.update(.02,{entered:true,network},false);c.step(.02,{x:1,y:1});
 }};
});
await message(0,{type:'lift',to:300});assert(!room.lifts);
for(const r of riders)r.tick();
await message(0,{type:'lift',to:301});assert(!room.lifts);
await message(0,{type:'lift',to:200,call:true});assert(!room.lifts);
await Promise.all([message(0,{type:'lift',to:300}),message(1,{type:'lift',to:50})]);
const trip=room.lifts[group];assert.equal(trip.to,300);assert.equal(trip.riders.length,2);
for(now=time+20;now<trip.end;now+=20){
 for(const r of riders){
  r.tick();assert.equal(r.c.pos.y,-position(trip,now));
  assert(!r.lift.prompt);assert(Math.abs(r.c.pos.x-r.lift.origin().x)<=1.36);
  if(now>time+500)assert(r.c.pos.x>r.lift.origin().x+1.2,'can walk on deck');
 }
 if(now===time+5000){join(2);assert.deepEqual(server.stateFor('c').lift,trip)}
}
for(const r of riders){r.tick();assert.equal(r.c.pos.y,-300)}
now+=1000;
await message(2,{type:'lift-foot',mode:'foot',pos:[X,0,Z+3]});
await message(2,{type:'lift',call:true,to:0});
assert.equal(room.lifts[group].to,0);
console.log('PASS two clients, shared Worker, conflicting and invalid requests, late join, recall');
