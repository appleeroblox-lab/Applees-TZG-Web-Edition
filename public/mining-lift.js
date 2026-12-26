import {depthLimit} from './cave-layout.js';
import {chamberFloor,routeFloor,mainFloor} from './lift-paths.js';
import {X,Z,stages,idle,depart,position,aboard,landing} from './lift-motion.js';
import {loadLift,assemble} from './lift-model.js';
import {liftUI,liftAudio} from './lift-ui.js';

export class MiningLift{
 constructor(crew,scene,sfx,clear,notify){
  this.crew=crew;crew.lift=this;this.scene=scene;this.notify=notify;
  this.panel=liftUI(clear,(to,call)=>this.request(to,call));
  this.sound=liftAudio(sfx);
  this.solo=new Map();this.clock=0;this.depth=0;this.trip=idle();
 }
 seat(id,pose){
   if(!this.moving)return;
   const r=this.trip.riders.find(r=>r.id===id);
   if(r){
    const x=pose?.x??r.x,z=pose?.z??r.z;
    return {x:Math.max(X-1.36,Math.min(X+1.36,x)),z:Math.max(Z-1.28,Math.min(Z+1.35,z)),y:-this.depth};
   }
 }
 underground(){
  const {pos:p,inCave}=this.crew;
  return inCave&&(this.riding||this.floor(p.x,p.z)!=null);
 }
 floor(x,z){
  if(!this.body||this.body!==this.crew.surface.body)return;
  if(aboard(x,z)&&this.view&&(this.riding||!this.moving&&Math.abs(this.crew.pos.y+this.depth)<3))return -this.depth;
  if(this.crew.inCave)return chamberFloor(this.body,x,this.crew.pos.y,z)??routeFloor(this.body,x,this.crew.pos.y,z);
 }
 blocked(x,z){
  if(!this.body||this.body!==this.crew.surface.body)return;
  const {pos:p,inCave}=this.crew;
  if(this.riding)return Math.abs(x-X)>1.36||z<Z-1.28||z>Z+1.35;
  if(Math.abs(x-X)<2.77&&z>Z-2.23&&z<Z+2){
   if(!this.view||this.moving||!aboard(x,z)||Math.abs(p.y+this.depth)>.65)return true;
   return !(aboard(p.x,p.z)||p.z>=Z+2&&Math.abs(x-X)<1.32);
  }
  if(inCave){
   if(this.floor(x,z)!=null)return false;
   if(this.underground()&&!mainFloor(this.body,x,p.y,z))return true;
  }
 }
 camera(p){
  if(aboard(p.x,p.z)&&Math.abs(p.y+this.depth)<4)return p.y+this.depth<.15||p.y+this.depth>2.9;
  if(!this.body||!this.crew.inCave)return;
  const f=chamberFloor(this.body,p.x,p.y,p.z,.16);
  if(f!=null)return p.y-f<.15||p.y-f>7;
  const link=routeFloor(this.body,p.x,p.y,p.z,.15);
  if(link!=null)return p.y-link<.15||p.y-link>3.7;
  if(this.underground()&&!mainFloor(this.body,p.x,p.y,p.z))return true;
 }
 sample(){
  this.net.send({type:'lift-foot',mode:'foot',room:this.net.room.id,group:this.group,pos:this.crew.pos.toArray()});
  this.sent=performance.now();
 }
 request(to,call){
  if(this.moving||!this.levels.includes(to)||to===this.depth||!this.ready)return;
  const {x,z}=this.crew.pos;
  if(this.net){
   const {room}=this.net;if(!room)return;
   this.sample();
   this.net.send({type:'lift',room:room.id,epoch:room.epoch,group:this.group,to,call});
  }else this.solo.set(this.group,depart(this.depth,to,this.clock,call?[]:[{id:'solo',x,z}]));
 }
 hide(){this.panel(null);this.sound(false,0,false)}
 update(dt,multi,blocked){
  const c=this.crew,p=c.pos,s=c.surface,body=s.active&&s.body?.solid?s.body:null;
  const net=multi?.entered?multi.network:null;
  if(body!==this.body||net!==this.net||net?.room&&net.room.id!==this.roomId){
   this.roomId=net?.room?.id;
   this.view?.dispose();this.view=null;this.body=body;this.net=net;
   this.riding=this.moving=false;this.trip=idle();this.sent=-Infinity;
   if(body){this.group='body:'+body.id;this.limit=depthLimit(body);this.levels=stages(this.limit)}
   if(net)net.liftSeat=this.seat.bind(this);
  }
  if(!body){this.hide();return}
  const player=c.onFoot?p:s.pos;
  const range=Math.hypot(player.x-X,player.z-Z);
  if(!this.view&&range<155){
   if(this.template){
    this.view=assemble(this.template,this.limit);this.scene.add(this.view.root);
   }else if(!this.loading&&performance.now()>(this.retry||0)){
    this.loading=loadLift().then(asset=>{this.template=asset}).catch(()=>{
     this.retry=performance.now()+8000;this.notify('Elevator model unavailable. Retrying…');
    }).finally(()=>{this.loading=null});
   }
  }
  this.clock+=dt*1000;
  const now=net?Date.now()+(net.serverOffset||0):this.clock;
  const same=net?.room?.players.find(v=>v.id===net.self)?.location===this.group;
  this.ready=!net||!!(same&&net.socket?.readyState===1&&net.snapshot?.liftEnabled&&!net.roomRecovery);
  const next=net?(same?net.snapshot.lift:null):this.solo.get(this.group);
  if(next)this.trip=next;
  if(this.ready&&net&&!next&&this.trip.end)this.trip=idle();
  const was=this.moving;
  this.moving=now<this.trip.end;
  this.depth=position(this.trip,now);
  const seat=this.trip.riders.find(r=>r.id===(net?.self??'solo'));
  if(c.onFoot&&seat&&(this.riding||this.moving&&range<3&&Math.abs(p.y+this.trip.from)<2)){
   // Only vertical motion comes from the car. Retain each player's walking input.
   if(!this.riding){
    const start=this.seat(seat.id,p);
    p.x=start.x;p.z=start.z;
    c.previousPos.copy(p);
   }
   p.y=c.previousPos.y=-this.depth;c.velocityY=0;
   c.climbing=c.swimming=false;c.inCave=this.depth>0;
   this.riding=this.moving;
  }else{
   this.riding=false;
   // A rider who entered after the server locked the doors stays at the
   // departure landing. Do not let gravity resolve against a different level.
   if(c.onFoot&&this.moving&&!was&&aboard(p.x,p.z)&&Math.abs(p.y+this.trip.from)<2){
    p.z=Z+2.06;c.previousPos.copy(p);
   }
  }
  if(this.view){
   this.view.root.visible=range<155;
   if(this.view.root.visible)this.view.move(this.depth,this.moving,player.y);
  }
  if(!c.onFoot||!this.view||range>12){this.hide();return}
  const volume=Math.max(0,1-Math.hypot(range,p.y+this.depth)/12);
  this.sound(this.moving,volume,was&&!this.moving);
  if(this.ready&&net&&range<9&&performance.now()-this.sent>200)this.sample();
  const inside=aboard(p.x,p.z)&&Math.abs(p.y+this.depth)<.35;
  const here=this.levels.find(d=>Math.abs(d+p.y)<.35);
  this.panel(!this.moving&&!blocked&&(inside||here!=null&&landing(p.x,p.z))?
   {inside,here,levels:this.levels,depth:this.depth,to:this.trip.to,moving:this.moving,ready:this.ready}:null);
 }
}
