import {core} from './cave-layout.js';

const up=[[0,0x25df67],[.25,0x36cffa],[.6,0x1268ed],[1,0x07164c]];
const down=[[0,0x25df67],[.15,0x90522c],[.55,0xff841b],[1,0xf31918]];
export function altitudeMeter(alt,exit,limit=core){
 const fraction=Math.min(1,Math.abs(alt)/(alt<0?limit:exit));
 const stops=alt<0?down:up;
 const i=stops.findIndex(([p],i)=>i&&fraction<=p);
 const [lo,a]=stops[i-1],[hi,b]=stops[i];
 const t=(fraction-lo)/(hi-lo);
 const rgb=[16,8,0].map(s=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t));
 return {width:50+Math.sign(alt)*50*fraction,color:'rgb('+rgb.join(',')+')'};
}
export function paintAltitude(el,alt,exit,gas,limit=core){
 const {width,color}=gas?{width:Math.max(0,Math.min(100,alt/exit*100)),color:''}:altitudeMeter(alt,exit,limit);
 el.style.transition='width 180ms linear, background-color 180ms linear';
 el.style.width=width+'%';
 el.style.background=color;
}
