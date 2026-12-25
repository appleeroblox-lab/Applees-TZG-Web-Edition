import {earthBiome} from './earth-biomes.js?v=122';

// Distances are positive into the tunnel. Positions stay in planet-local metres.
export const entrance={x:-32,z:16};
export const layers=[
 {end:100,rarities:['COMMON'],count:6},
 {end:270,rarities:['COMMON','RARE'],count:8},
 {end:500,rarities:['RARE','EPIC','EXOTIC'],count:10}
];
export const core=layers.at(-1).end;
export const distanceAt=z=>entrance.z-z;
// Survey stations [distance, depth]. Gentle rises break up the descents.
// Flat shelves at the low points let water meet the rock on all sides.
const grade=[[0,0],[32,15.36],[94,46],[126,41],[221,89],[257,104],
 [275,104],[306,101],[435,168],[488,179],[557,217],[590,211],
 [710,274],[755,291],[781,291],[812,283],[945,353],[1005,369],
 [1097,420],[1130,414],[1240,474],[1300,core]];
export const length=grade.at(-1)[0];
export function floorAt(t){
 if(t<=0)return 0;
 for(let i=1;i<grade.length;i++){
  const [end,depth]=grade[i];
  if(t<=end){
   const [start,y]=grade[i-1];
   return -y-(depth-y)*(t-start)/(end-start);
  }
 }
 return -core;
}
// Centre, half length, added width, roof lift, signed spine offset, spine length.
const rooms=[
 [82,34,10,7,4,15],[162,22,4,10,0,0],[266,43,14,11,0,0],
 [380,47,13,6,-6,24],[505,26,6,4,0,0],[615,51,16,15,7,28],
 [768,55,19,12,0,0],[874,29,8,5,-4,13],[1007,45,12,16,0,0],
 [1164,54,17,8,-7,30],[1282,31,9,10,0,0]
];
export const pools=[{from:257,to:275},{from:755,to:781}];
export const spines=rooms.filter(r=>r[4]);
const roomAt=t=>rooms.find(([mid,half])=>Math.abs(t-mid)<half);
function swell(t,column){
 const room=roomAt(t);
 return room?room[column]*(1-((t-room[0])/room[1])**2)**2:0;
}
export const throat=t=>Math.max(0,Math.min(1,(t-16)/24));
export const center=t=>entrance.x+throat(t)*(24*Math.sin((t-28)*.021)+
  13*Math.sin((t-28)*.0337)+3*Math.sin((t-28)*.081));
export const radius=t=>3.5+throat(t)*(2.1+swell(t,2)+1.2*Math.sin(t*.073)+.65*Math.cos(t*.19));
export const ceiling=t=>5.3+throat(t)*(1.4+swell(t,3)+.95*Math.sin(t*.093));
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
 // Append two infill passes so existing depleted IDs keep their layer.
 for(let pass=0;pass<3;pass++){
  let start=20;
  for(const layer of layers){
   const end=grade.findIndex(([,depth])=>depth>=layer.end);
   const [a,y]=grade[end-1],[b,h]=grade[end];
   const limit=a+(layer.end-y)*(b-a)/(h-y);
   for(let i=0;i<layer.count;i++){
    const t=start+(limit-start)*(i+(pass+.25)/3)/layer.count;
    const depth=-floorAt(t),z=entrance.z-t;
    const side=(i+pass)%2?1:-1;
    let x=center(t)+side*Math.min(radius(t)-1.45,3.85);
    if(pillarBlocks(x,t,1))x=center(t)-side*3.6;
    const zone=geology(body,x,z);
    const rarity=layer.rarities[(i+seed+pass)%layer.rarities.length];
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
   start=limit;
  }
 }
 return out;
}

export function pillar(t){
 const room=roomAt(t);
 if(!room?.[4])return 0;
 return Math.abs(room[4])*.63*Math.sqrt(Math.max(0,1-((t-room[0])/room[5])**2));
}
export function pillarBlocks(x,t,margin=.4){
 const width=pillar(t);
 return width>0&&Math.abs(x-center(t)-roomAt(t)[4])<width+margin;
}
