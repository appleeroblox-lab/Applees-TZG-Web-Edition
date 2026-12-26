import {X,Z,stages} from './lift-motion.js';
import {center,radius,entrance,distanceAt,floorAt,depthLimit,length,branches} from './cave-layout.js';

export const west=-166,turn=Z+6;
const cache=new WeakMap();
export function paths(body){
 if(cache.has(body))return cache.get(body);
 const rows=stages(depthLimit(body)).slice(1).map(d=>{
  let at=16;
  while(at<length-6&&-floorAt(at,body)<d)at++;
  // Keep the new openings clear of existing branch mouths and their bends.
  for(const b of branches)if(Math.abs(at-b.at)<20)at=b.at+(at<b.at?-24:24);
  return {at,d,side:-1,z:entrance.z-at};
 });
 cache.set(body,rows);
 return rows;
}
export const edge=t=>center(t)-radius(t);
export function height(body,d,x,t){
 const u=Math.min(1,Math.max(0,(x-edge(t)+45)/44));
 return -d+(floorAt(t,body)+d)*u*u*(3-2*u);
}
// Sample only the level at the player's feet. A corridor passing below
// another tunnel must never take over its collision or camera.
export function passageFloor(body,x,y,z,margin=.42){
 if(y> -24)return;
 const t=distanceAt(z);
 for(const r of paths(body)){
  if(Math.abs(r.d+y)>18)continue;
  const w=2-margin;
  if(Math.abs(x-X)<=w&&z>=Z+2&&z<=turn+w||
    Math.abs(z-turn)<=w&&x>=west-w&&x<=X+w||
    Math.abs(x-west)<=w&&z>=r.z-w&&z<=turn+w)return -r.d;
  if(Math.abs(z-r.z)<=w&&x>=west-w&&x<=edge(t)+1.1)return height(body,r.d,x,t);
 }
}
