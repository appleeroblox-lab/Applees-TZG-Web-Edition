// Shared metres and server milliseconds. Positive depth points down.
export const X=-42,Z=14;
export function stages(limit){
 const result=[0];
 for(let d=50;d<limit;d+=50)result.push(d);
 result.push(limit);
 return result;
}
export function idle(){return {from:0,to:0,start:0,end:0,riders:[]}}
export function position(trip,now){
 if(now>=trip.end)return trip.to;
 const u=Math.max(0,(now-trip.start)/(trip.end-trip.start));
 return trip.from+(trip.to-trip.from)*u*u*(3-2*u);
}
export function depart(from,to,now,riders){
 const start=now+250;
 return {from,to,start,end:start+1800+Math.abs(to-from)*100,riders};
}
export const aboard=(x,z)=>Math.abs(x-X)<=1.54&&z>=Z-1.38&&z<Z+2;
export const landing=(x,z)=>Math.abs(x-X)<=2.05&&z>=Z+2&&z<=Z+4.5;
