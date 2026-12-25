import assert from 'node:assert/strict';
import {build} from '../multiplayer/build-stars.mjs';
import data from '../multiplayer/stellar-data.mjs';
import {SurfaceSession} from '../public/surface.js';
import {gasDamage,advance,exposure,heatRadius,sample,zones} from '../multiplayer/thermal.mjs';
import {MultiplayerLobby} from '../multiplayer/worker.mjs';
import {stellarSession} from '../public/stellar-session.js';
import {Flight} from '../public/flight.js';
import {bodies} from '../public/catalog.js';

assert.deepEqual(data,JSON.parse(JSON.stringify(build())),'refresh Worker catalog');
const systems=zones(),sun=systems.get('Sol')[0];
assert.equal(sun.outer,.9*578943.759609);
assert.equal(systems.get('TRAPPIST-1')[0].outer,14400);
assert.equal(heatRadius({radius:100,luminosity:4},1000),2000);
assert(systems.has('Proto Solar System'));
for(const stars of systems.values())for(const star of stars)assert(star.outer>star.radius);
const at=d=>[sun.pos[0]+d,0,0];
assert.equal(exposure([sun],at(sun.outer+1)),0);
assert.equal(exposure([sun],at(sun.outer-1)),1);
assert.equal(exposure([sun],at(sun.radius+1)),20);
assert.equal(exposure([sun],at(sun.radius)),Infinity);
assert.equal(exposure([sun],at(-50000),at(50000)),Infinity);
const flight=new Flight(bodies);
flight.pos.fromArray(at(-50000));flight.collide(flight.pos.clone().fromArray(at(50000)));
assert.equal(flight.event.type,'starContact');
assert.equal(exposure([sun],flight.pos.toArray()),Infinity);
const p={};
advance(p,0,7);advance(p,3999,0);advance(p,4000,1);
assert.equal(p.hp,100);
advance(p,16000);advance(p,16000);
assert.equal(p.hp,97);
const q=[0,0,0,1];
const warp={};
sample(warp,{system:'Sol',body:'Earth',pos:[0,0,0],q},0,systems);
assert(!sample(warp,{system:'Proxima',pos:[0,0,0],q},100,systems));
assert(!sample(warp,{system:'Sol',pos:at(1),q},100,systems));
sample(warp,{system:'Sol',warp:'Sun',pos:[0,0,0],q},200,systems);
assert.equal(sample(warp,{system:'Sol',pos:at(sun.radius+100),q},10200,systems).heat,20);

const clock=Date.now;
try{
 for(const solo of [true,false]){
  let now=1000000,alarm,boot;
  Date.now=()=>now;
  const sockets=(solo?['pilot']:['pilot','peer']).map(id=>({
   data:{id,name:id,solo,authUntil:now+60000,window:now,messages:0},readyState:1,events:[],
   serializeAttachment(v){this.data=v},deserializeAttachment(){return structuredClone(this.data)},
   send(v){this.events.push(JSON.parse(v))},close(){this.readyState=3}
  }));
  const store=new Map();
  const ctx={getWebSockets:id=>sockets.filter(s=>!id||s.data.id===id),blockConcurrencyWhile(fn){boot=fn()},
   storage:{sql:{exec:()=>[]},get:k=>structuredClone(store.get(k)),put:(k,v)=>store.set(k,structuredClone(v)),getAlarm:()=>alarm,setAlarm:v=>alarm=v}};
  let server=new MultiplayerLobby(ctx,{});await boot;
  const room=server.lobby.join(sockets[0].data,null,now,true);
  const send=m=>server.webSocketMessage(sockets[0],JSON.stringify(m));
  const view=()=>server.stateFor('pilot').room.players[0];
  const pose=d=>send({type:'flight',room:room.id,system:'Sol',pos:at(d),q,hp:999,damage:0,durability:999,loss:{ready:true}});
  if(!solo){
   server.lobby.join(sockets[1].data,room.id,now);
   Object.assign(room.players[1],{location:'space:Sol',anchor:at(14000)});
  }
  const pilot=room.players[0];
  const gasPose=z=>send({type:'flight',room:room.id,system:'Sol',body:'Jupiter',pos:[0,0,z],q});
  await gasPose(479);
  assert(view().gas&&!view().heat);
  assert.equal(alarm,now+5000);
  now+=4999;await gasPose(479);assert.equal(view().durability,100);
  now++;alarm=null;await server.alarm();assert.equal(view().durability,95);
  await gasPose(105);
  now+=5000;alarm=null;await server.alarm();assert.equal(view().durability,85);
  await gasPose(104);
  assert.equal(view().loss.reason,'Gas Giant Core Collision');
  assert.deepEqual(pilot.loss.pos,[0,0,104]);
  assert.equal(view().location,'body:Jupiter');
  async function recover(){
   const loss=view().loss;now=loss.respawnAt;alarm=null;await server.alarm();
   assert.equal(view().durability,100);
   await send({type:'respawn-ack',id:loss.id});
   assert(!view().loss&&!view().gas);
  }
  await recover();
  // Start a separate flight in the black-hole group.
  delete pilot.track;
  const blackHolePose=z=>send({type:'flight',room:room.id,system:'TON 618',pos:[0,0,z],q});
  await blackHolePose(5000);
  assert(!view().loss,'the luminous disk is safe');
  now+=150;await blackHolePose(-5000);
  assert.equal(view().loss.reason,'Black Hole Collision');
  await recover();
  delete pilot.track;
  await pose(14000);
  assert.equal(view().durability,100);assert.equal(alarm,now+4000);
  now+=3999;await pose(14000);assert.equal(view().durability,100);
  now++;alarm=null;await server.alarm();assert.equal(view().durability,80);
  await pose(14000);assert.equal(view().durability,80);
  server=new MultiplayerLobby(ctx,{});await boot;
  assert.equal(view().durability,80);
  now+=16000;alarm=null;await server.alarm();
  const loss=view().loss;
  assert.equal(loss.reason,'Thermal Damage');assert.equal(view().durability,0);
  if(!solo){
   const observer=sockets[1].events.at(-1).room.players[0];
   assert.equal(observer.durability,0);assert.deepEqual(observer.loss.pos,at(14000));
  }
  await pose(0);await send({type:'respawn-ack',id:loss.id});assert.equal(view().loss.id,loss.id);
  now=loss.respawnAt;alarm=null;await server.alarm();
  assert.equal(view().location,'body:Earth');assert.equal(view().durability,100);
  await send({type:'respawn-ack',id:loss.id});assert(!view().loss);
  now+=6000;await pose(20000);now+=160;await pose(-20000);
  assert.equal(view().loss.reason,'Stellar Collision');
 }
}finally{Date.now=clock}
const out=[];
const net={room:{id:'a',players:[{id:'me',durability:100}]},self:'me',socket:{readyState:1,bufferedAmount:0},send:m=>out.push(m)};
const client=stellarSession({flight,surface:{},crew:{},hud(){},notice:{}});
for(let i=0;i<20;i++)client.update(true,{entered:true,network:net},false,false);
assert.equal(out.length,1);assert.equal(out[0].type,'flight');assert(!('durability' in out[0]));
console.log('PASS stellar catalog, sweep, time, warp, solo, multiplayer, reconnect, Earth recovery and sample coalescing');

const {durabilityHUD,notifications}=await import('../public/stellar-hud.js');
let extraHits=0;
const alerts=[],row={querySelector:()=>({style:{}})};
const draw=durabilityHUD(row,{show:(...args)=>alerts.push(args),damage(){extraHits++},hide(){}});
draw({durability:100,heat:false},true);assert(!row.hidden);
for(const durability of [100,80,60,40,20,1])draw({durability,heat:true},true);
draw({durability:1,heat:true},true);
assert.equal(extraHits,3);
draw({durability:1,heat:false},true);
assert.deepEqual(alerts.map(a=>a[0]),['Warning: Entering Heat Zone','Your ship is taking thermal damage!',
 'Warning: Critical Ship Durability','You have exited the Heat Zone']);
draw({durability:1},false);assert(row.hidden);
draw({durability:0,loss:{}},true);assert(row.hidden);
const cues=[],stops=[],label={},timers=new Map(),bar={animate(frames,opts){assert.equal(opts.duration,3000)}};
const realTimer=setTimeout,clear=clearTimeout;
try{
 globalThis.setTimeout=(fn,ms)=>{timers.set(ms,fn);return ms};
 globalThis.clearTimeout=id=>timers.delete(id);
 const notice=notifications({querySelector:q=>q==='i'?bar:label,classList:{toggle(){},remove(){},add(){}}},
  {start:async name=>{cues.push(name);return {source:{stop(){stops.push(name)}}}}});
 notice.show('Normal');await Promise.resolve();
 notice.show('Normal');notice.show('Warning',true);
 assert.deepEqual(stops,['notification']);assert.equal(label.textContent,'Normal');
 timers.get(200)();await Promise.resolve();
 assert.equal(label.textContent,'Warning');assert.deepEqual(cues,['notification','notificationWarning']);
 timers.get(3200)();assert.equal(stops.length,2);
}finally{globalThis.setTimeout=realTimer;globalThis.clearTimeout=clear}
console.log('PASS durability HUD, warning thresholds, replacement, countdown and audio cancellation');

draw({durability:10,heat:true},true);
draw({durability:0,loss:{reason:'Thermal Damage'}},true);
draw({durability:0,loss:{reason:'Thermal Damage'}},true);
assert.equal(extraHits,3,'no warning on a fatal hit');
const classes=new Set(),percent={style:{},classList:{
 toggle(k,on){if(on)classes.add(k);else classes.delete(k)},remove(k){classes.delete(k)}
}};
const events=[];
const update=durabilityHUD({querySelector:()=>percent},{damage:()=>events.push('warning'),show:t=>events.push(t),hide(){}});
for(const durability of [100,80,60,40,20]){
 update({durability,heat:true},true);
 assert.equal(classes.has('critical'),durability===20);
}
assert.equal(events.length,5);
update({durability:0,heat:false},true);
update({durability:0,loss:{reason:'Thermal Damage'}},true);
assert.equal(events.length,5);
assert(!classes.has('critical'));
update({durability:100,heat:false},true);assert(!classes.has('critical'));
console.log('PASS red text blink threshold, silent fatal hit and reset');

const {speedLimit,C_UNITS}=await import('../public/speed-control.js');
for(const [distance,expected] of [[(sun.radius+sun.outer)/2,3],[sun.outer,5],[sun.outer*1.00001,10.0001],[2*sun.outer,20],[6*sun.outer,50]]){
 const [x,y,z]=at(distance);
 const ship={system:'Sol',pos:{x,y,z},maxSpeedC:50};
 for(const boost of [false,true]){
  for(const maximum of [50,7,2]){
   ship.maxSpeedC=maximum;
   assert(Math.abs(speedLimit(ship,false,boost)/C_UNITS-Math.min(maximum,expected))<1e-6);
  }
 }
}
console.log('PASS heat boundary, distance scaling and configured ceiling during boost');

const holes=bodies.filter(b=>b.type==='BLACK HOLE');
const ton=holes.find(b=>b.name==='TON 618');
assert(ton&&ton.pos.length()===0);
for(const b of holes){
 assert.equal(b.name,b.system);assert.equal(b.pos.length(),0);assert.equal(holes.filter(h=>h.system===b.system).length,1);assert.equal(bodies.filter(p=>p.system===b.system&&p.type==='MOON').length,1);
 const f=new Flight(bodies);f.system=b.system;
 const start=b.pos.clone();start.z+=b.r*4;
 f.pos.copy(b.pos);f.pos.z-=b.r*4;
 f.collide(start);
 assert.equal(f.event.type,'blackHoleContact');
 const radius=data.find(d=>d.id===b.id).radius;
 assert(Math.abs(f.pos.distanceTo(b.pos)-radius)<1e-5);
 const frame=sample({},{system:b.system,pos:f.pos.toArray(),q},0,systems);
 assert.equal(frame.impact,'Black Hole Collision');
}
const jupiter=bodies.find(b=>b.name==='Jupiter');
const gasFlight=new Flight(bodies),interior=new SurfaceSession(gasFlight);
interior.enter(jupiter);interior.pos.set(0,0,104.01);gasFlight.q.identity();
interior.step(1/60,{z:1});
assert.equal(interior.event.type,'coreContact');assert(interior.coreDistance<=104);
const pressure={};
advance(pressure,0,0,5);advance(pressure,4999,0,0);advance(pressure,6000);
assert.equal(pressure.hp,100);assert.equal(pressure.nextHit,0);
advance(pressure,7000,0,10);assert.equal(advance(pressure,57000),'Gas Giant Pressure');
assert.equal(pressure.hp,0);
for(const b of data.filter(b=>b.gasExit)){
 assert.equal(gasDamage(b.gasExit-1,b.gasExit),5);
 assert.equal(gasDamage(105,b.gasExit),10);
 assert.equal(gasDamage((b.gasExit+104)/2,b.gasExit),8);
}
const warnings=[];
const showPressure=durabilityHUD({querySelector:()=>({style:{}})},{show:(...args)=>warnings.push(args),hide(){}});
for(const durability of [100,95,20])showPressure({durability,gas:true},true);
assert.equal(warnings.length,3);
assert(warnings.every(([message,warn])=>warn&&/pressure/i.test(message)));
console.log('PASS pressure timing, core destruction, black hole sweeps, TON 618, solo and multiplayer recovery');
const {HORIZON_SPEED,BRAKING_DISTANCE}=await import('../public/speed-control.js');
for(const hole of holes){
 const f=new Flight(bodies);f.system=hole.system;f.speedHold=true;f.maxSpeedC=50;
 const edge=data.find(x=>x.id===hole.id).radius;
 let previous=0;
 for(const t of [0,.01,.1,.2,.5,.9,1]){
  f.pos.copy(hole.pos);f.pos.z+=edge+t*BRAKING_DISTANCE;
  const cap=speedLimit(f,false,true);
  assert(cap>previous);previous=cap;
  if(!t)assert(Math.abs(cap*100-40000)<1e-6);
 }
 assert.equal(previous,50*C_UNITS);f.maxSpeedC=3;assert.equal(speedLimit(f),3*C_UNITS);
 f.maxSpeedC=50;f.pos.z=edge+.1*BRAKING_DISTANCE;f.cruiseSpeed=BRAKING_DISTANCE;
 f.input.z=1;f.input.boost=true;f.step(1/60);
 assert(f.vel.length()<=speedLimit(f)+1e-6&&f.vel.length()>HORIZON_SPEED);
}
for(const b of bodies.filter(x=>/GAS GIANT|ICE GIANT/.test(x.type))){
 const f=new Flight(bodies),s=new SurfaceSession(f);
 f.input.boost=f.boostWindow=f.boostHeld=true;s.enter(b);
 assert.equal(s.vel.length(),22);assert.equal(speedLimit(f,true,true),22);
 f.cruiseSpeed=500;f.input.boost=f.boostWindow=true;
 s.step(1/60,{z:1,y:1,x:1,boost:true});
 assert(s.vel.length()<=22.000001&&!f.boostWindow&&!f.input.boost&&!f.boostHeld);
}
console.log('PASS 22 m/s gas cap, boost cancellation and black hole approach limits');
