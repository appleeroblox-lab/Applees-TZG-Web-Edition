import {X,Z,stages} from './lift-motion.js';
import {depthLimit} from './cave-layout.js';

const cache=new WeakMap();
export function chambers(body){
 if(!cache.has(body)){
  let seed=0;
  for(const char of String(body.id))seed=(seed*31+char.charCodeAt(0))>>>0;
  cache.set(body,stages(depthLimit(body)).slice(1).map(d=>({
   d,at:junction(body,d),side:-1,phase:(seed%628)*.01+d*.047,span:23+3*Math.sin(seed+d),height:12+3*Math.cos(seed+d*.16)
  })));
 }
 return cache.get(body);
}
export function chamberAt(body,y){
 if(y> -25)return;
 return chambers(body).find(r=>Math.abs(y+r.d)<19);
}
export function radius(r,a){
 const k=r.phase;
 const raw=r.span+3.3*Math.cos(3*a+k)+2.3*Math.sin(5*a-k)+1.2*Math.cos(9*a+k)+.55*Math.sin(13*a-2*k);
 // Ease the rim into the western branch without a rectangular doorway.
 const f=Math.min(1,Math.max(0,(Math.abs(Math.abs(a)-Math.PI)-.21)/.36));
 return r.span+(raw-r.span)*f*f*(3-2*f);

}
export function ground(r,u,v){
 const t=Math.max(0,Math.min(1,(Math.hypot(u,v)-4)/10));
 return -r.d+t*t*(3-2*t)*(.52+.25*Math.sin(.45*u+r.phase)+.24*Math.cos(.42*v-r.phase));
}
export function chamberFloor(body,x,y,z,margin=.5){
 const r=chamberAt(body,y);
 if(!r)return;
 const u=x-X,v=z-Z;
 if(Math.abs(u)<2.72&&Math.abs(v)<2)return;
 if(Math.hypot(u,v)<=radius(r,Math.atan2(v,u))-margin)return ground(r,u,v);
}

import {floorAt,center,radius as width,length,entrance,branches,distanceAt,outside} from './cave-layout.js';
import {CatmullRomCurve3,Vector3} from './vendor/three.module.js';
export const bank=t=>center(t)-width(t);
function junction(body,d){
 let at=20;
 while(at<length-6&&-floorAt(at,body)<d)at++;
 for(const b of branches)if(Math.abs(at-b.at)<20)at=b.at+(at<b.at?-24:24);
 return at;
}
export function mainFloor(body,x,y,z){
 const t=distanceAt(z);
 return t>=16&&Math.abs(floorAt(t,body)-y)<3&&!outside(x,z);
}
export function rim(r,i){
 const a=i*Math.PI/48,R=radius(r,a);
 return {x:X+R*Math.cos(a),z:Z+R*Math.sin(a)};
}
export function link(body,r){
 if(r.route)return r.route;
 const start=rim(r,48),end=bank(r.at),z=entrance.z-r.at;
 const points=[[start.x,Z],[start.x-16,Z],[-115,Z+6*Math.sin(r.phase)],[-143,Z-7],[-165,Z-42]];
 for(let v=Z-86;v>z+78;v-=54)
  points.push([-173+16*Math.sin(v*.041+r.phase),v]);
 points.push([-168,z+45],[-151,z+9],[-122,z-4],[(end-118)/2,z+3],[end-16,z],[end,z]);
 const curve=new CatmullRomCurve3(points.map(([x,v])=>new Vector3(x,0,v)));
 const total=curve.getLength(),count=Math.ceil(total/2),rows=[],chunks=[];
 for(let i=0;i<=count;i++){
  const u=i/count,s=u*total,left=total-s;
  const {x,z}=curve.getPointAt(u),t=curve.getTangentAt(u);
  const fade=Math.min(1,s/18,left/18);
  const w=3.65+fade*(.85*Math.sin(s*.17)+.52*Math.sin(s*.32)+3.2*Math.max(0,Math.cos(s*.052+r.phase))**4);
  const y=-r.d+fade*(.83+.44*Math.sin(s*.116)+.35*Math.sin(s*.057+r.phase));
  const row={x,z,s,w,y,dx:-t.z,dz:t.x,fade,start:Math.max(0,1-s/14),end:Math.max(0,1-left/17)};
  rows.push(row);
  if(i%22===0&&i<count)chunks.push({i,x,z});
 }
 return r.route={rows,chunks};
}
// A shared cross section drives the floor, the arch and the two rock seams.
export function section(body,r,row,i){
 const q=(i-3)/3,t=r.at+3-i;
 const a=rim(r,45+i),w=row.w;
 let x=row.x+q*w*row.dx,z=row.z+q*w*row.dz,y=row.y;
 if(row.start){
  x+=row.start*(a.x-rim(r,48).x);
  z+=row.start*(a.z-Z+q*3.65);
  y+=row.start*(ground(r,a.x-X,a.z-Z)+r.d);
 }
 if(row.end){
  x+=row.end*(bank(t)-bank(r.at));
  z+=row.end*q*(3-3.65);
  y+=row.end*(floorAt(t,body)+r.d);
 }
 const arch=Math.sqrt(Math.max(0,1-q*q));
 const roof=3+arch*1.65+row.fade*(.45*Math.cos(row.s*.24+i*.52)+arch*(w-3)*.87);
 return {x,z,y,roof};
}
// Sample the two floor triangles drawn between each neighbouring pair of
// rings. Never step from one survey row to another as if they were stairs.
function triangle(a,b,c,x,z){
 const dx=x-a.x,dz=z-a.z,ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z;
 const det=ux*vz-uz*vx;
 if(Math.abs(det)<1e-8)return;
 const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
 if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)return a.y+u*(b.y-a.y)+v*(c.y-a.y);
}
function ring(body,r,row){
 return row.floor??=Array.from({length:7},(_,i)=>section(body,r,row,i));
}
export function routeFloor(body,x,y,z,margin=.5){
 const r=chamberAt(body,y);
 if(!r||x>32||z>Z+18||distanceAt(z)>r.at+18)return;
 const t=distanceAt(z);
 if(Math.abs(t-r.at)<=3-margin&&Math.abs(x-bank(t))<1.25)return floorAt(t,body);
 if(Math.abs(z-Z)<r.span*.18&&Math.abs(x-X+r.span)<1.2)return ground(r,x-X,z-Z);
 const {rows,chunks}=link(body,r);
 for(const c of chunks){
  if(Math.abs(x-c.x)>56||Math.abs(z-c.z)>56)continue;
  for(let i=c.i;i<c.i+22&&i<rows.length-1;i++){
   const row=rows[i],dx=x-row.x,dz=z-row.z;
   if(dx*dx+dz*dz>(row.w+5)**2)continue;
   if(Math.abs(dx*row.dx+dz*row.dz)>row.w-margin+.2)continue;
   const a=ring(body,r,row),b=ring(body,r,rows[i+1]);
   for(let j=0;j<6;j++){
    const h=triangle(a[j],a[j+1],b[j],x,z)??triangle(b[j],a[j+1],b[j+1],x,z);
    if(h!=null)return h;
   }
  }
 }
}
