import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/vendor/three.module.js';
import {Crew} from '../public/crew.js';
import {earth,bodies} from '../public/catalog.js';
import {SurfaceCollisions} from '../public/surface-collision.js';
import {MiningLift} from '../public/mining-lift.js';
import {assemble,decodeLift} from '../public/lift-model.js';
import {X,Z,position,stages,idle} from '../public/lift-motion.js';
import {paths,turn,west,edge} from '../public/lift-paths.js';
import {depthLimit,center,floorAt} from '../public/cave-layout.js';
import {Lobby,MultiplayerLobby} from '../multiplayer/worker.mjs';
import {tunnel} from '../public/cave-view.js';
import limits from '../multiplayer/lift-depths.mjs';
const buffer=await readFile(new URL('../public/models/TZG-Mining-Elevator.glb',import.meta.url));
const template=await decodeLift(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length),()=>({}));
function fixture(body,x=X){
 const s={active:true,body,pos:new T.Vector3()},c=new Crew(s);new SurfaceCollisions(s);
 c.onFoot=true;c.pos.set(x,0,Z);c.previousPos.copy(c.pos);
 const lift=Object.assign(Object.create(MiningLift.prototype),{crew:c,scene:new T.Scene(),template,sound(){},panel(){},solo:new Map(),clock:0,trip:idle()});
 c.lift=lift;lift.update(0,null,false);
 return {c,lift};
}
for(const body of [earth,bodies.find(b=>b.id==='Moon')]){
 const {c,lift}=fixture(body);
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
   if(!lift.moving)break;
  }
  assert.equal(lift.depth,d);assert.equal(lift.view.car.position.y,.29-d);
 }
 for(const r of paths(body)){
  ride(r.d);walk('z',turn);walk('x',west);walk('z',r.z);walk('x',center(r.at));
  assert(Math.abs(c.pos.y-floorAt(r.at,body))<.01);
  const cave=new T.Mesh(tunnel(body,Math.floor(r.at/48)),new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster(new T.Vector3(edge(r.at)-2,c.pos.y+1,r.z),new T.Vector3(1,0,0),0,4);
  assert.equal(ray.intersectObject(cave).length,0);
  walk('x',west);walk('z',turn);walk('x',X);walk('z',Z);
 }
 ride(0);assert(!c.inCave);walk('z',Z+3);
 lift.solo.clear();lift.trip={...idle(),to:50};lift.update(0,null,false);
 assert(c.blocked(X,Z+1.99));ride(0,true);walk('z',Z);
 console.log('PASS',body.id,'all stages and cave links both ways, calls, gate and deck');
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
 for(const r of riders){r.tick();assert.equal(r.c.pos.y,-position(trip,now))}
 if(now===time+5000){join(2);assert.deepEqual(server.stateFor('c').lift,trip)}
}
for(const r of riders){r.tick();assert.equal(r.c.pos.y,-300)}
now+=1000;
await message(2,{type:'lift-foot',mode:'foot',pos:[X,0,Z+3]});
await message(2,{type:'lift',call:true,to:0});
assert.equal(room.lifts[group].to,0);
console.log('PASS two clients, shared Worker, conflicting and invalid requests, late join, recall');
