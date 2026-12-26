import {stages,depart,aboard,landing,idle,X,Z} from '../public/lift-motion.js';
import limits from './lift-depths.mjs';
const samples=new WeakMap();
export function recordFoot(p,m,now){
 const v=m.pos;
 if(!p?.connected||p.loss||m.mode!=='foot'||!p.track?.body||m.group!=='body:'+p.track.body||!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||
    p.location!==m.group||!Object.hasOwn(limits,m.group)||!p.anchor)return;
 const [x,y,z]=v,old=samples.get(p);
 if(Math.abs(x-X)>10||Math.abs(z-Z)>10||Math.hypot(...v.map((n,i)=>n-p.anchor[i]))>1500||
    y>3||y< -limits[m.group]-1)return;
 if(old&&old.group===m.group){
  const dt=now-old.at;
  if(dt<75||Math.hypot(x-old.x,z-old.z)>1+dt*.012||Math.abs(y-old.y)>2+dt*.019)return;
 }
 samples.set(p,{x,y,z,at:now,group:m.group});
}
export function requestLift(room,p,m,now){
 const group=p?.location;
 if(!room||room.id!==m.room||room.expires<=now||room.epoch!==m.epoch||!Object.hasOwn(limits,group)||
    group!==m.group||!stages(limits[group]).includes(m.to))return;
 const previous=room.lifts?.[group]??idle();
 if(now<previous.end+550||previous.to===m.to)return;
 const riders=[];
 let valid=false;
 for(const peer of room.players){
  const v=samples.get(peer);
  if(!peer.connected||peer.loss||group!=='body:'+peer.track?.body||peer.location!==group||peer.last+100000<=now||v?.group!==group||now-v.at>850)continue;
  const {x,y,z}=v;
  const inside=aboard(x,z)&&Math.abs(y+previous.to)<.35;
  if(inside)riders.push({id:peer.id,x,z:Math.min(z,Z+1.48)});
  if(peer===p)valid=m.call===true?landing(x,z)&&Math.abs(y+m.to)<.35:inside;
 }
 if(!valid)return;
 return (room.lifts??={})[group]=depart(previous.to,m.to,now,riders);
}
