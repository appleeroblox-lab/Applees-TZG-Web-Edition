import {hasAtmosphere} from './atmospheric-flight.js?v=168';
import {earthBiome} from './earth-biomes.js?v=122';

// Distances are positive into the tunnel. Positions stay in planet-local metres.
export const entrance={x:-32,z:16};
export const layers=[
 {end:65,rarities:['COMMON'],count:6},
 {end:165,rarities:['COMMON','RARE'],count:8},
 {end:300,rarities:['RARE','EPIC','EXOTIC'],count:10}
];
export const core=layers.at(-1).end;
const limits=new WeakMap();
export function depthLimit(body){
 if(!body)return core;
 if(!limits.has(body))limits.set(body,hasAtmosphere(body)?core:200);
 return limits.get(body);
}
export const depthAtGrade=(gradeDepth,body)=>gradeDepth<=15.36?gradeDepth:
 15.36+(gradeDepth-15.36)*(depthLimit(body)-15.36)/(500-15.36);
export const distanceAt=z=>entrance.z-z;
// Survey stations [distance, depth]. Gentle rises break up the descents.
// Flat shelves at the low points let water meet the rock on all sides.
const grade=[[0,0],[32,15.36],[94,46],[126,41],[221,89],[257,104],
 [275,104],[306,101],[435,168],[488,179],[557,217],[590,211],
 [710,274],[755,291],[781,291],[812,283],[945,353],[1005,369],
 [1097,420],[1130,414],[1240,474],[1282,500],[1300,500]];
export const length=grade.at(-1)[0];
// Smooth the slope transitions with a short box filter. Physics, ore and
// rendering all interpolate these same metre samples, including flat shelves.
function raw(t){
 if(t<=0)return 0;
 for(let i=1;i<grade.length;i++){
  const [end,depth]=grade[i];
  if(t<=end){
   const [start,y]=grade[i-1];
   return y+(depth-y)*(t-start)/(end-start);
  }
 }
 return 500;
}
const samples=Array.from({length:length+1},(_,t)=>{
 if(t<20)return raw(t);
 let sum=0;
 for(let d=-5;d<=5;d++)sum+=raw(t+d);
 return sum/11;
});
export function floorAt(t,body){
 if(t<=0)return 0;
 if(t>=length)return -depthLimit(body);
 const i=Math.floor(t);
 return -depthAtGrade(samples[i]+(samples[i+1]-samples[i])*(t-i),body);
}
// Keep a distinct molten band above each world's final lake.
const atmospheric={stone:50,slate:130,ore:195,magma:255};
const airless={stone:20,slate:105,ore:160,magma:190};
export const bands=body=>depthLimit(body)===core?atmospheric:airless;
export function strata(body,depth){
 const band=bands(body);
 if(depth>=band.magma)return 'magma';
 if(depth>=band.ore)return band===atmospheric?'fractured':'iron';
 if(depth>=band.slate)return 'slate';
 return depth>=band.stone?'stone':'surface';
}
// Centre, half length, added width, roof lift, signed spine offset, spine length.
const rooms=[
 [82,34,10,7,4,15],[162,22,4,10,0,0],[266,43,14,11,0,0],
 [380,47,13,6,-6,24],[505,26,6,4,0,0],[615,51,16,15,7,28],
 [768,55,19,12,0,0],[874,29,8,5,-4,13],[1007,45,12,16,0,0],
 [1164,54,17,8,-7,30],[1290,48,23,21,0,0]
];
export const pools=[{from:257,to:275},{from:755,to:781}];
export const spines=rooms.filter(r=>r[4]);
const roomAt=t=>rooms.find(([mid,half])=>Math.abs(t-mid)<half);
function swell(t,column){
 const room=roomAt(t);
 return room?room[column]*(1-((t-room[0])/room[1])**2)**2:0;
}
export const throat=t=>Math.max(0,Math.min(1,(t-16)/24));
export const center=t=>t>length?center(length):entrance.x+throat(t)*(24*Math.sin((t-28)*.021)+
  13*Math.sin((t-28)*.0337)+3*Math.sin((t-28)*.081));
export const radius=t=>t>length?radius(length)+(t-length)*.45:3.5+throat(t)*(2.1+swell(t,2)+1.2*Math.sin(t*.073)+.65*Math.cos(t*.19));
export const ceiling=t=>t>length?ceiling(length):5.3+throat(t)*(1.4+swell(t,3)+.95*Math.sin(t*.093));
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
// Side passages are cut into the arch. d measures outward from its wall,
// so the same curved portal is used for the mesh, movement and camera.
export const branches=[
 {at:117,side:-1,len:58,bend:11},{at:207,side:1,len:74,bend:-15},
 {at:325,side:1,len:47,bend:-8},{at:465,side:1,len:85,bend:14},
 {at:578,side:-1,len:62,bend:-13},{at:684,side:1,len:48,bend:9},
 {at:828,side:-1,len:77,bend:16},{at:952,side:1,len:52,bend:-9},
 {at:1077,side:1,len:82,bend:14},{at:1221,side:1,len:67,bend:-11}
];
export function passage(b,d){
 const u=Math.max(0,Math.min(1,d/b.len));
 const hall=Math.exp(-(((u-.84)*8)**2))*Math.min(1,u*8);
 const mid=b.at+b.bend*Math.sin(u*u*5)+3*Math.sin(u*11)*u;
 const width=4+Math.sin(u*13)*.85+hall*(b.len/12);
 return {mid,width,roof:4+2*Math.sin(u*5)**2+hall*7};
}
export const branchX=(b,d,t)=>center(t)+b.side*(radius(t)+d);
export function branchAt(x,t,margin=0){
 for(const b of branches){
  if(Math.abs(t-b.at)>34)continue;
  const d=(x-center(t))*b.side-radius(t);
  if(d< -1||d>b.len-margin)continue;
  const shape=passage(b,d);
  if(Math.abs(t-shape.mid)<=shape.width-margin)return shape;
 }
 return null;
}
export function caveRoof(x,t){
 return branchAt(x,t)?.roof??ceiling(t);
}
export function outside(x,z,margin=.8){
 const t=distanceAt(z);
 return pillarBlocks(x,t)||t<0||t>length+2||(Math.abs(x-center(t))>radius(t)-margin&&!branchAt(x,t,margin));
}
export function caveCameraBlocked(p,body){
 const t=distanceAt(p.z),h=p.y-floorAt(t,body);
 if(t<openLength){
  if(p.y>.2)return false;
  return !inOpening(p.x,p.z)||h<.24;
 }
 const side=branchAt(p.x,t,.45);
 if(side)return h<.24||h>side.roof-.35;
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
 return crew.inCave?Math.max(-depthLimit(surface.body),crew.pos.y):Math.max(0,crew.pos.y-crew.ground());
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
 const visited=new Set();
 // Reserve two EPIC slots on the main route, retaining the same save IDs.
 const gems=['emerald','diamond'];
 // Append two infill passes so existing depleted IDs keep their layer.
 for(let pass=0;pass<3;pass++){
  let start=20;
  for(const layer of layers){
   const target=[100,270,500][layers.indexOf(layer)];
   const end=grade.findIndex(([,depth])=>depth>=target);
   const [a,y]=grade[end-1],[b,h]=grade[end];
   const limit=a+(target-y)*(b-a)/(h-y);
   for(let i=0;i<layer.count;i++){
    let t=start+(limit-start)*(i+(pass+.25)/3)/layer.count;

    const side=(i+pass)%2?1:-1;
    let x=center(t)+side*Math.min(radius(t)-1.45,3.85);
    if(pillarBlocks(x,t,1))x=center(t)-side*3.6;
    // Reserve the final infill pass for discoveries beyond the portals.
    if(pass===2){
     const branch=branches.find(b=>!visited.has(b)&&Math.abs(b.at-t)<37);
     if(branch){
      visited.add(branch);
      const d=branch.len*.82;
      t=passage(branch,d).mid;
      x=branchX(branch,d,t);
     }
    }
    const depth=-floorAt(t,body),z=entrance.z-t;
    const zone=geology(body,x,z);
    const rarity=layer.rarities[(i+seed+pass)%layer.rarities.length];
    const pool=definitions.filter(d=>d.rarity===rarity&&allowed(d.id,zone));
    const local=pool.filter(d=>({ice:frozen,lava,dry,lunar})[zone]?.has(d.id));
    const choices=local.length&&i%3===0?local:pool;
    const index=out.length;
    const rolled=local===choices?local[(seed+Math.floor(i/3))%local.length]:
      choices[((seed>>>i)+index*17)%choices.length];
    // Keep an established Earth gold deposit within the eligible rare pool.
    const featured=pass===0&&rarity==="EPIC"&&gems.length?gems.shift():null;
    const d=featured?pool.find(item=>item.id===featured)??rolled:body.name==="Earth"&&index===12 ? pool.find(item=>item.id==="gold")??rolled : rolled;
    const gem=d.id==='diamond'||d.id==='emerald';
    const size=gem ? .68 : .44+(index%3)*.07;
    if(featured)x=center(t)+side*1.9;
    if(featured&&pillarBlocks(x,t,1))x=center(t)-side*1.9;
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
 // Include the flared rock base and the offset at each tip.
 for(const [mid,,,,shift,half] of spines){
  const d=Math.max(0,Math.abs(t-mid)-.16);
  if(d>=half)continue;
  const base=Math.abs(shift)*.63*Math.sqrt(1-(d/half)**2);
  if(Math.abs(x-center(t)-shift)<base*1.15+margin+.14)return true;
 }
 return false;
}
