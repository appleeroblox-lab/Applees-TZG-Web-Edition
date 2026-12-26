import {X,Z,stages} from './lift-motion.js';
import {depthLimit} from './cave-layout.js';

const cache=new WeakMap();
export function chambers(body){
 if(!cache.has(body)){
  const airless=depthLimit(body)===200;
  let seed=0;
  for(const char of String(body.id))seed=(seed*31+char.charCodeAt(0))>>>0;
  cache.set(body,stages(depthLimit(body)).slice(1).map(d=>({
   d,at:junction(body,d),side:-1,phase:(seed%628)*.01+d*.047,airless,span:airless?13.5+Math.sin(seed+d):23+3*Math.sin(seed+d),height:12+3*Math.cos(seed+d*.16)
  })).map(r=>({...r,x:bank(r.at)-(airless?21.6:46.6),z:entrance.z-r.at})));
 }
 return cache.get(body);
}
// Keep the car aligned to each landing while the doors are in view.
// Interpolate between the surveyed locations inside the enclosed shaft.
export function shaft(body,depth){
 let a={x:X,z:Z,d:0};
 for(const b of chambers(body)){
  if(depth<=b.d){
   const u=Math.max(0,Math.min(1,(depth-a.d-10)/(b.d-a.d-20))),t=u*u*(3-2*u);
   return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
  }
  a=b;
 }
 return a;
}
export function chamberAt(body,y){
 if(y> -25)return;
 return chambers(body).find(r=>Math.abs(y+r.d)<19);
}
export function radius(r,a){
 const k=r.phase;
 const raw=r.span+(r.airless?6*Math.sin(a)**2:0)+3.3*Math.cos(3*a+k)+2.3*Math.sin(5*a-k)+1.2*Math.cos(9*a+k)+.55*Math.sin(13*a-2*k);
 // Ease the rim into the eastern branch without a rectangular doorway.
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
 const u=r.x-x,v=z-r.z;
 if(Math.abs(u)<2.72&&Math.abs(v)<2)return;
 if(Math.hypot(u,v)<=radius(r,Math.atan2(v,u))-margin)return ground(r,u,v);
}

import {floorAt,center,radius as width,length,entrance,branches,distanceAt,outside} from './cave-layout.js';
import {CatmullRomCurve3,Vector3} from './vendor/three.module.js';
export const bank=t=>center(t)-width(t);
function junction(body,d){
 let at=20;
 while(at<length-6&&-floorAt(at,body)<d)at++;
 // The west landing needs a clear approach. An east branch only needs
 // distinct portal rings, so the connection can stay at the requested depth.
 for(const b of branches)if(Math.abs(at-b.at)<(b.side<0?20:8))at=b.at+(at<b.at?-24:24);
 return at;
}
export function mainFloor(body,x,y,z){
 const t=distanceAt(z);
 return t>=16&&Math.abs(floorAt(t,body)-y)<3&&!outside(x,z);
}
export function rim(r,i){
 const a=i*Math.PI/48,R=radius(r,a);
 return {x:r.x-R*Math.cos(a),z:r.z+R*Math.sin(a)};
}
export function link(body,r){
 if(r.route)return r.route;
 const start=rim(r,48),end=bank(r.at),z=entrance.z-r.at;
 const bend=(r.airless?.38:2.1)*Math.sin(r.phase),step=(end-start.x)*.21;
 const points=[[start.x,z],[start.x+step,z],[(start.x+end)/2,z+bend],[end-step,z],[end,z]];
 const curve=new CatmullRomCurve3(points.map(([x,v])=>new Vector3(x,0,v)));
 const total=curve.getLength(),count=Math.max(10,Math.ceil(total/2)),rows=[],chunks=[];
 for(let i=0;i<=count;i++){
  const u=i/count,s=u*total,left=total-s;
  const {x,z}=curve.getPointAt(u),t=curve.getTangentAt(u);
  const blend=Math.min(9,total/2),fade=Math.min(1,s/blend,left/blend)*(r.airless?.24:1);
  const w=3.65+fade*(.85*Math.sin(s*.17)+.52*Math.sin(s*.32)+3.2*Math.max(0,Math.cos(s*.052+r.phase))**4);
  const y=-r.d+fade*(.83+.44*Math.sin(s*.116)+.35*Math.sin(s*.057+r.phase));
  const row={x,z,s,w,y,dx:-t.z,dz:t.x,fade,start:Math.max(0,1-s/blend),end:Math.max(0,1-left/blend)};
  rows.push(row);
  if(i%22===0&&i<count)chunks.push({i,x,z});
 }
 return r.route={rows,chunks};
}
// A shared cross section drives the floor, the arch and the two rock seams.
export function section(body,r,row,i){
 const q=(i-3)/3,t=r.at+3-i;
 const a=rim(r,51-i),w=row.w;
 let x=row.x+q*w*row.dx,z=row.z+q*w*row.dz,y=row.y;
 if(row.start){
  x+=row.start*(a.x-rim(r,48).x);
  z+=row.start*(a.z-r.z-q*3.65);
  y+=row.start*(ground(r,r.x-a.x,a.z-r.z)+r.d);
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
 if(!r||x<r.x||Math.abs(z-r.z)>18)return;
 const t=distanceAt(z);
 if(Math.abs(t-r.at)<=3-margin&&x>=bank(t)-.2&&x<bank(t)+1.25)return floorAt(t,body);
 if(Math.abs(z-r.z)<r.span*.18&&Math.abs(x-r.x-r.span)<1.2)return ground(r,r.x-x,z-r.z);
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
