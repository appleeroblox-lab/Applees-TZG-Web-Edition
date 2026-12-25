import {GAS_CORE_RADIUS} from '../public/ship-hazards.js';
import data from './stellar-data.mjs';
export const MAX_HP=100, INTERVAL=4000;
export const GAS_INTERVAL=5000;
const holes=new Map();
for(const hole of data.filter(b=>b.hole)){
 if(!holes.has(hole.system))holes.set(hole.system,[]);
 holes.get(hole.system).push(hole);
}
const byId=new Map(data.map(b=>[b.id,b]));
const knownSystems=new Set(data.map(b=>b.system));
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function heatRadius(star,scale=520000){
 if(star.nearest>0)return .9*star.nearest;
 return Math.max(star.radius*1.1,scale*Math.sqrt(star.luminosity));
}
export function zones(scale){
 const systems=new Map();
 for(const star of data.filter(b=>b.star)){
  if(!systems.has(star.system))systems.set(star.system,[]);
  systems.get(star.system).push({...star,outer:heatRadius(star,scale)});
 }
 return systems;
}
export function exposure(stars,pos,start=pos){
 const delta=pos.map((x,i)=>x-start[i]),len2=delta.reduce((a,x)=>a+x*x,0);
 let damage=0;
 for(const s of stars){
  const t=len2?Math.max(0,Math.min(1,delta.reduce((a,x,i)=>a+x*(s.pos[i]-start[i]),0)/len2)):0;
  const closest=start.map((x,i)=>x+t*delta[i]);
  if(distance(closest,s.pos)<=s.radius+1e-6)return Infinity;
  const d=distance(pos,s.pos);
  if(d<=s.outer)damage=Math.max(damage,1+Math.round(19*(s.outer-d)/(s.outer-s.radius)));
 }
 return damage;
}
function crosses(start,end,center,radius){
 let dot=0,sq=0;
 for(let i=0;i<3;i++){
  const v=end[i]-start[i];
  dot+=(center[i]-start[i])*v;sq+=v*v;
 }
 const t=sq?Math.max(0,Math.min(1,dot/sq)):0;
 return distance(center,start.map((v,i)=>v+(end[i]-v)*t))<=radius+1e-6;
}
export function gasDamage(distanceToCore,exitRadius){
 const depth=(exitRadius-distanceToCore)/(exitRadius-GAS_CORE_RADIUS);
 return 5+Math.round(5*Math.min(1,Math.max(0,depth)));
}
function hazards(systems,system,pos,from,body,local){
 for(const hole of holes.get(system)||[]){
  if(crosses(from,pos,hole.pos,hole.radius))return {impact:'Black Hole Collision'};
 }
 if(body?.gasExit){
  const radius=Math.hypot(...local);
  if(radius<=GAS_CORE_RADIUS+1e-6)return {impact:'Gas Giant Core Collision'};
  if(radius<body.gasExit)return {gas:gasDamage(radius,body.gasExit),heat:0};
 }
 return {heat:exposure(systems.get(system)||[],pos,from)};
}
export function reset(p){
 p.hp=MAX_HP;p.gas=0;p.heat=0;p.nextHit=0;
 const earth=byId.get('Earth');
 p.track={pos:earth.pos,system:earth.system,at:Date.now(),body:earth.id,radius:earth.radius,credit:0,q:[0,0,0,1]};
 p.warp=null;
}
// One clock per ship. No browser time, damage or health fields enter this function.
export function advance(p,now,heat=p.heat||0,gas=p.gas||0){
 if(p.loss)return;
 p.hp??=MAX_HP;
 if(heat===Infinity){p.hp=0;return 'Stellar Collision'}
 if(!!gas!==!!p.gas)p.nextHit=0;
 p.gas=gas;
 if(gas){
  p.heat=0;
  if(!p.nextHit)p.nextHit=now+GAS_INTERVAL;
  while(now>=p.nextHit&&p.hp>0){
   p.hp=Math.max(0,p.hp-gas);
   p.nextHit+=GAS_INTERVAL;
  }
  if(!p.hp)return 'Gas Giant Pressure';
  return;
 }
 if(!heat){p.nextHit=0;p.heat=0;return}
 if(!p.nextHit)p.nextHit=now+INTERVAL;
 while(now>=p.nextHit&&p.hp>0){
  p.hp=Math.max(0,p.hp-(p.nextHit===now?heat:p.heat));
  p.nextHit+=INTERVAL;
 }
 p.heat=heat;
 if(!p.hp)return 'Thermal Damage';
}
// Space coordinates use catalog units. Surface poses use local coordinates and
// are projected onto the server's canonical body for stellar measurements.
export function sample(p,m,now,systems){
 const prev=p.track, body=byId.get(m.body);
 const system=body?.system??m.system;
 if((m.body!=null&&(!body?.surface||body.star))||!knownSystems.has(system)||system!==m.system)return false;
 const pos=body?.pos??m.pos, elapsed=prev?(now-prev.at)/1000:0;
 const dest=byId.get(m.warp);
 if(m.warp!=null&&!dest)return false;
 if(dest){
  if(body)return false;
  if(!p.warp){
   const available=(prev?.credit??0)+Math.max(0,elapsed)*300000+(prev?.radius||0)+2000;
   if(prev&&(prev.system!==system||distance(prev.pos,pos)>available))return false;
   p.warp={id:dest.id,at:now,start:pos,system};
  }
  const path=p.warp,seconds=(now-path.at)/1000;
  if(path.id!==dest.id)return false;
  if(path.system===dest.system){
   if(system!==path.system)return false;
   // The local warp is a smoothstep along a straight line. Allow for the
   // destination clearance and packet jitter, never an arbitrary system jump.
   const span=distance(path.start,dest.pos);
   const t=Math.min(1,Math.max(0,seconds/9)),maxProgress=t*t*(3-2*t);
   const progress=span?distance(pos,path.start)/span:0;
   const expected=path.start.map((x,i)=>x+(dest.pos[i]-x)*progress);
   const margin=dest.radius*12+2000;
   if(distance(pos,expected)>margin||progress*span>span*maxProgress+margin)return false;
  }else if(system===path.system){
   if(distance(pos,path.start)>2000)return false;
  }else if(system!==dest.system||seconds<4.5||distance(pos,dest.pos)>dest.radius*12+20000)return false;
  p.track={pos,system,at:now,credit:135000,q:m.q};
  const from=prev?.system===system?prev.pos:pos;
  return hazards(systems,system,pos,from);

 }
 const target=byId.get(p.warp?.id);
 const saved=m.view&&p.views?.some(v=>v.system===system&&distance(pos,v.pos)<1);
 const arrived=saved||target&&now-p.warp.at>=9000&&system===target.system&&
  distance(pos,target.pos)<=target.radius*12+20000;
 // Existing Earth restart and validated developer surface travel never repair a ship.
 const resetBody=body&&(body.id==='Earth'||(body.id==='Proto Earth'&&prev?.system===system)||p.debugTarget===body.id);
 const same=prev&&system===prev.system&&!saved&&!resetBody;
 if(body&&p.debugTarget===body.id)delete p.debugTarget;
 let credit=135000;
 if(prev&&!arrived&&!resetBody){
  if(!same)return false;
  const d=distance(prev.pos,pos);
  const allowance=prev.body||body?(prev.radius||0)+(body?.radius||0)+100:0;
  const available=prev.credit+Math.min(30,elapsed)*300000;
  if(d>available+allowance)return false;
  credit=Math.min(credit,available-Math.max(0,d-allowance));
 }
 if(m.bookmark&&!body){
  p.views=[...(p.views||[]).slice(-29),{pos,system}];
 }
 p.warp=null;
 p.track={pos,system,at:now,credit,body:body?.id,local:body?.gasExit?m.pos:undefined,radius:body?.radius||0,q:m.q};
 return hazards(systems,system,pos,same?prev.pos:pos,body,m.pos);
}
