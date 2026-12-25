import {earthBiome} from './earth-biomes.js?v=122';

// Distances are positive into the tunnel. Positions stay in planet-local metres.
export const entrance={x:-32,z:16};
export const layers=[
 {end:100,rarities:['COMMON'],count:6},
 {end:1000,rarities:['COMMON','RARE'],count:8},
 {end:3000,rarities:['RARE','EPIC','EXOTIC'],count:10}
];
export const core=layers.at(-1).end;
export const lip=0, slope=.48, length=(core-lip)/slope;
export const distanceAt=z=>entrance.z-z;
export const floorAt=t=>-Math.min(core,lip+slope*Math.max(0,t));
// The straight throat fits the 8 x 16 metre cut in both terrain LODs.
export const throat=t=>Math.max(0,Math.min(1,(t-16)/16));
export const center=t=>entrance.x+throat(t)*(6*Math.sin(t*.041)+2*Math.sin(t*.097));
export const radius=t=>3.5+throat(t)*(1.8+4.6*chamber(t)+1.4*Math.sin(t*.073)+.6*Math.cos(t*.19));
export const ceiling=t=>5.3+throat(t)*(1.5+3*chamber(t)+1.1*Math.sin(t*.093));
// The rim and the walking boundary interpolate the same one-metre samples.
export const openLength=16;
function rimSample(t,side){
 const taper=Math.sin(Math.PI*t/openLength);
 return Math.min(3.92,1.82+1.68*t/openLength+taper*(.79+.36*Math.sin(t*1.23+side)+.25*side*Math.cos(t*.83)));
}
export function rimWidth(t,side){
 const a=Math.floor(t),f=t-a;
 return rimSample(a,side)*(1-f)+rimSample(a+1,side)*f;
}
export function inOpening(x,z){
 const t=distanceAt(z);
 return t>0&&t<openLength&&Math.abs(x-entrance.x)<rimWidth(t,Math.sign(x-entrance.x));
}
export function outside(x,z,margin=.8){
 const t=distanceAt(z);
 return pillarBlocks(x,t)||t<0||t>length+2||Math.abs(x-center(t))>radius(t)-margin;
}
export function caveCameraBlocked(p){
 const t=distanceAt(p.z),h=p.y-floorAt(t);
 if(t<openLength){
  if(p.y>.2)return false;
  return !inOpening(p.x,p.z)||h<.24;
 }
 return outside(p.x,p.z,.45)||h<.24||h>ceiling(t)-.8||
   (h>3&&Math.abs(p.x-center(t))>radius(t)*.65);
}
export function caveStep(crew){
 if(!crew.surface.body?.solid)return;
 const p=crew.pos;
 if(crew.inCave){
  if(distanceAt(p.z)<openLength&&!inOpening(p.x,p.z))crew.inCave=false;
 }else if(inOpening(p.x,p.z)){
  crew.inCave=true;
  crew.swimming=false;
 }
}
export function signedAltitude(surface,crew){
 if(!crew.onFoot)return surface.altitude;
 return crew.inCave?Math.max(-core,crew.pos.y):Math.max(0,crew.pos.y-crew.ground());
}
const frozen=new Set(['ice','methane','ammonia']);
const dry=new Set(['gypsum','perchlorate','salt','sulfur']);
const lava=new Set(['basalt','obsidian','olivine','sulfur','pyrite','titanium']);
const lunar=new Set(['helium','ilmenite','anorthite']);
export function geology(body,x,z){
 const name=body.terrainBase||body.name;
 if(body.oceanWorld)return 'ice';
 if(name==='Earth'){
  const biome=earthBiome(x,z);
  return biome.snow?'ice':biome.sound==='sand'?'dry':'temperate';
 }
 if(body.volcanic||['Venus','Io','Theia'].includes(name))return 'lava';
 if(/ice|icy|frozen|Titan|Europa|Pluto|Eris|Ceres|Triton|Enceladus|Ganymede|Callisto|Makemake|Haumea|Rhea|Ariel|Dione|Mimas|Charon|Iapetus|Oberon|Tethys|Miranda|Umbriel|Dysnomia/i.test(name+' '+body.type))return 'ice';
 if(/Mars|Mercury/.test(name))return 'dry';
 return /moon|asteroid/i.test(body.type)||name==='Moon'?'lunar':'rock';
}
export function allowed(id,zone){
 if(frozen.has(id)||id==='cryonite')return zone==='ice';
 if(lunar.has(id))return zone==='lunar';
 if(dry.has(id))return zone==='dry'||(id==='sulfur'&&zone==='lava');
 if(id==='obsidian'||id==='sunstone')return zone==='lava'||zone==='dry';
 if(id==='prismarine')return zone==='ice'||zone==='temperate';
 return true;
}
export function deposits(body,definitions,seed,V){
 const out=[];
 let start=12;
 for(const layer of layers){
  for(let i=0;i<layer.count;i++){
   const depth=start+(layer.end-start)*(i+.32)/(layer.count-.25);
   const t=(depth-lip)/slope,z=entrance.z-t;
   const x=center(t)+(i%2?1:-1)*(radius(t)-1.65);
   const zone=geology(body,x,z);
   const rarity=layer.rarities[(i+seed)%layer.rarities.length];
   const pool=definitions.filter(d=>d.rarity===rarity&&allowed(d.id,zone));
   const local=pool.filter(d=>({ice:frozen,lava,dry,lunar})[zone]?.has(d.id));
   const choices=local.length&&i%3===0?local:pool;
   const index=out.length;
   const rolled=local===choices?local[(seed+Math.floor(i/3))%local.length]:
     choices[((seed>>>i)+index*17)%choices.length];
   // Keep an established Earth gold deposit within the eligible rare pool.
   const d=body.name==="Earth"&&index===12 ? pool.find(item=>item.id==="gold")??rolled : rolled;
   const size=.44+(index%3)*.07;
   out.push({...d,id:body.id+'@'+index,body:body.id,type:d.id,zone,
    pos:V(x,-depth+size*.48,z),radius:size,maxHp:d.hp});
  }
  start=layer.end;
 }
 return out;
}

// Split the wider chambers around a stone spine. Keep the centreline clear
// so either branch rejoins the same route without a second surface opening.
export function chamber(t){
 const offset=(t%144)-72;
 return Math.max(0,1-(offset/23)**2)**2;
}
export function pillar(t){
 const offset=(t%144)-72;
 return 1.65*Math.sqrt(Math.max(0,1-(offset/9)**2));
}
export function pillarBlocks(x,t,margin=.4){
 const width=pillar(t);
 return width>0&&Math.abs(x-center(t)-3.3)<width+margin;
}
