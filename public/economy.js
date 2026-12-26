import {chambers,link,section,ground as chamberGround,radius as chamberRadius} from './lift-paths.js';
import {deposits,geology,allowed,layers} from './cave-layout.js';

import {treeFromId,TREE_HP,TREE_REACH} from './tree-data.js?v=170';
import {warpQuote} from './warp-pricing.js?v=105';
import {blockBounds,canToggleDoor,doorObstructed} from './door-rules.js';
import {validMount,inferMount} from './placement-rules.js';
import {padHeightAt} from './surface-layout.js';
import {V} from './flight.js?v=170';
import {surfaceHeight} from './surface.js?v=170';
const definitions=[
['quartz','Quartz','#d9f2ff',60,55],['iron','Iron Ore','#9b6e58',100,70],['copper','Copper Ore','#dd9563',80,65],['bauxite','Bauxite','#c57b4f',100,80],['gold','Gold','#edc66b',180,180],['mica','Mica','#bc9fc2',60,50],['feldspar','Feldspar','#d4ad9c',80,60],['graphite','Graphite','#4d596a',100,85],
['ilmenite','Ilmenite','#747a97',140,110],['anorthite','Anorthite','#d1d0c0',100,90],['basalt','Basalt','#727584',120,80],['silica','Silica','#b4d8e0',60,65],['helium','Helium-3 Mineral','#94e0e1',200,220],['hematite','Hematite','#b34f43',140,110],['olivine','Olivine','#93ae58',100,100],['gypsum','Gypsum','#e7d4b7',60,65],['perchlorate','Perchlorate','#d5b9a5',80,85],['sulfur','Sulfur','#dfcf55',80,90],['pyrite','Pyrite','#c3ab61',140,130],['corundum','Corundum','#d7809d',180,170],['titanium','Titanium Ore','#9bafc4',180,160],['obsidian','Obsidian','#504d72',160,140],['ice','Water Ice','#a9e0f3',60,60],['methane','Methane Ice','#9bc8c1',80,90],['ammonia','Ammonia Ice','#d8c9df',80,95],['salt','Salt Crystals','#e4e2df',60,55],['cobalt','Cobalt Ore','#6587d0',140,145],['nickel','Nickel Ore','#9aa38c',120,115],['platinum','Platinum','#c7d2dc',220,250],['diamond','Diamond','#b8f8ff',280,380],['ruby','Ruby','#e56d8f',220,260],['emerald','Emerald','#5dd49c',220,270],['sapphire','Sapphire','#6da6ed',220,275],['lithium','Lithium Ore','#c6acda',120,135],['chromite','Chromite','#8c819a',160,155],['magnetite','Magnetite','#4b6380',140,125],['opal','Opal','#a6e8d1',160,190],['garnet','Garnet','#9c485f',180,185],['zircon','Zircon','#dfa275',200,210],['tungsten','Tungsten','#8f9aa9',240,240],
['lumenite','Lumenite','#83f0ca',180,240],['cryonite','Cryonite','#75b3f7',200,260],['starshard','Starshard','#c8a3ff',260,350],['voidglass','Voidglass','#8065bc',300,420],['sunstone','Sunstone','#f1ab64',220,280],['aetherite','Aetherite','#a6e7fc',280,380],['prismarine','Prismarine','#6ad3c6',200,250],['novaore','Nova Ore','#f389b7',300,450]
];
export const MINERALS=definitions.map(([id,name,color,hp,fp],i)=>({id,name,color,hp,fp,rarity:i>=40?'EXOTIC':fp>=240?'EPIC':fp>=130?'RARE':'COMMON',simulated:i>=40}));
export const CONCRETE_COLORS=[['white','White','#e1e3df'],['gray','Gray','#979e9e'],['charcoal','Charcoal','#555e63'],['black','Black','#30353b'],['red','Red','#bf5655'],['orange','Orange','#da9056'],['yellow','Yellow','#ddc46d'],['lime','Lime','#a7bd69'],['green','Green','#609174'],['cyan','Cyan','#70b6bd'],['blue','Blue','#5c87ba'],['indigo','Indigo','#6e75ad'],['purple','Purple','#9a79b2'],['pink','Pink','#d597ad'],['brown','Brown','#967965'],['sand','Sand','#c6b89c']];
export const TREE_LOG={id:'tree-log',name:'TreeLog',color:'#b78450',fp:10,rc:1,rarity:'COMMON',category:'Material'};
export const SNOW_BALL={id:'snow-ball',name:'SnowBall',kind:'material',category:'Material',color:'#e7f4ff',fp:0,rarity:'COMMON'};
export const CRAFTS=[
{id:'snow-block',name:'SnowBlock',kind:'block',color:'#e7f4ff',ingredients:{'snow-ball':12},output:1,buy:120,currency:'fp',bundle:10},
{id:'log-block',name:'LogBlock',kind:'block',color:'#8b5b34',ingredients:{'tree-log':1},output:1,buy:1000,currency:'fp',bundle:64},
{id:'wood-planks',name:'WoodPlanks',kind:'block',color:'#bc8d50',ingredients:{'tree-log':1},output:4,buy:1000,currency:'fp',bundle:64},
{id:'iron-saw',name:'Iron Saw',kind:'saw',color:'#bdcdd6',ingredients:{iron:2,copper:1},output:1,buy:8,currency:'rc',damage:25},
{id:'steel-saw',name:'Steel Saw',kind:'saw',color:'#77b8d5',ingredients:{iron:4,'tree-log':3},output:1,buy:30,currency:'rc',damage:50},
{id:'diamond-saw',name:'Diamond Saw',kind:'saw',color:'#78edee',ingredients:{diamond:2,'tree-log':5},output:1,buy:90,currency:'rc',damage:100},...CONCRETE_COLORS.map(([id,label,color])=>({id:'concrete-'+id,name:label+' Concrete',kind:'block',color,ingredients:{quartz:1},output:5,buy:1000,currency:'fp',bundle:64})),
{id:'tnt',name:'TNT',kind:'block',color:'#d75248',ingredients:{sulfur:2,iron:1},output:1,buy:180,currency:'fp'},
{id:'door',name:'Door',kind:'block',color:'#689fbb',ingredients:{iron:2,quartz:1},output:1,buy:120,currency:'fp'},
{id:'ladder',name:'Ladder',kind:'block',color:'#b58b5d',ingredients:{iron:2},output:1,buy:80,currency:'fp'},
{id:'torch',name:'Torch',kind:'block',color:'#ffc25d',ingredients:{iron:1,quartz:1},output:2,buy:60,currency:'fp'},
{id:'glass',name:'Glass Block',kind:'block',color:'#10151c',ingredients:{quartz:2},output:5,buy:1000,currency:'fp',bundle:64},
{id:'shovel',name:'Shovel',kind:'shovel',color:'#a6c9dc',ingredients:{iron:2,quartz:1},output:1,buy:10,currency:'rc'},
{id:'copper-pickaxe',name:'Copper Pickaxe',kind:'pickaxe',color:'#d99a65',ingredients:{copper:3,iron:1},output:1,buy:25,currency:'rc',damage:35},
{id:'steel-pickaxe',name:'Steel Pickaxe',kind:'pickaxe',color:'#b7d5ec',ingredients:{iron:5,cobalt:2},output:1,buy:60,currency:'rc',damage:50},
{id:'diamond-pickaxe',name:'Diamond Pickaxe',kind:'pickaxe',color:'#78edee',ingredients:{diamond:3,iron:5},output:1,buy:150,currency:'rc',damage:90}];
const byId=new Map([...MINERALS,TREE_LOG,SNOW_BALL,...CRAFTS.map(d=>({...d,fp:0,rarity:'CRAFTED'}))].map(r=>[r.id,r]));
export const TRADER=V(0,0,-45),REACH=6,EXPLORATION_RC=5;
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
export function ground(x,z){return surfaceHeight(x,z)+padHeightAt(x,z)}
export function minerals(body){return body?.solid?deposits(body,MINERALS,hash(body.id),V):[]}
function miningNodes(body){
 if(!body?.solid)return [];
 const seed=hash(body.id),nodes=minerals(body);
 // Append stable IDs after the original 72 so saves and depleted seams survive.
 for(const r of chambers(body)){
  const tier=layers.find(l=>r.d<=l.end)??layers.at(-1);
  for(let i=0;i<9;i++){
   const a=r.phase+i*2.4,distance=chamberRadius(r,a)*(.43+(i%4)*.145);
   const u=i===0?-2.9:i===1?2.9:Math.cos(a)*distance,v=i<2?6.6:Math.sin(a)*distance,x=r.x-u,z=r.z+v;
   const zone=geology(body,x,z),rarity=tier.rarities[i%tier.rarities.length];
   const pool=MINERALS.filter(m=>m.rarity===rarity&&allowed(m.id,zone));
   const gem=rarity==='EPIC'&&i===1?pool.find(m=>m.id===(r.d%100?'diamond':'emerald')):null;
   const m=gem??pool[(seed+r.d+i*7)%pool.length],size=i<2?.78:.49+(i%3)*.08;
   nodes.push({...m,id:body.id+'@'+nodes.length,body:body.id,type:m.id,zone,level:r.d,
    pos:V(x,chamberGround(r,u,v)+size*.48,z),radius:size,maxHp:m.hp});
  }
 }
 // Append passage deposits last to retain all existing chamber save IDs.
 for(const r of chambers(body)){
  const rows=link(body,r).rows;
  const tier=layers.find(l=>r.d<=l.end)??layers.at(-1);
  for(let i=0;i<3;i++){
   const row=rows[Math.round((rows.length-1)*(.2+.3*i))];
   const {x,y,z}=section(body,r,row,i===1?1:5);
   const zone=geology(body,x,z),rarity=tier.rarities[(i+1)%tier.rarities.length];
   const pool=MINERALS.filter(m=>m.rarity===rarity&&allowed(m.id,zone));
   const m=pool[(seed+r.d+i*5)%pool.length],size=.66+i*.06;
   nodes.push({...m,id:body.id+'@'+nodes.length,body:body.id,type:m.id,zone,level:r.d,passage:true,
    pos:V(x,y+size*.48,z),radius:size,maxHp:m.hp});
  }
 }
 return nodes;
}
export class Economy{
 constructor(bodies,data){this.bodies=bodies;this.fp=0;this.rc=0;this.inventory=new Map();this.placements=[];this.villages=new Set();this.residentVillages=new Set();this.openVillageDoors=new Set();this.villageCell='';this.removedVillageBlocks=new Set();this.worldRevision=0;this.placementRevision=0;this.treeRevision=0;this.visited=new Set(['Earth']);this.damage=new Map();this.depleted=new Set();this.cycle=0;this.equipped='pickaxe';this.selected=new Set();this.cooldown=0;this.swing=0;this.onChange=()=>{};this.onBlast=()=>{};this.onFuseTick=()=>{};this.load(data)}
 load(data){if(!data||typeof data!=='object')return;const amount=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1e12):0;this.placements=(Array.isArray(data.placements)?data.placements:[]).filter(p=>p&&p.origin!=="village"&&!p.settlement).map(p=>({...p,type:byId.get(p?.type)?.kind==='block'?p.type:'concrete-gray'})).filter(p=>p&&this.bodies.some(b=>b.id===p.body&&b.solid)&&[p.x,p.y,p.z].every(v=>Number.isFinite(v)&&Math.abs(v)<1e9)).slice(0,4096);this.fp=amount(data.fp);this.rc=amount(data.rc);this.cycle=amount(data.cycle);for(const id of Array.isArray(data.visited)?data.visited:[])if(this.bodies.some(b=>b.id===id))this.visited.add(id);for(const saved of Array.isArray(data.inventory)?data.inventory:[]){const row=saved&&{...saved,type:saved.type==='iron-block'?'concrete-gray':saved.type};if(!row||!byId.has(row.type)||!this.bodies.some(b=>b.id===row.body&&b.solid)||!amount(row.qty))continue;const key=row.body+'|'+row.type;this.inventory.set(key,{key,body:row.body,type:row.type,qty:Math.min(amount(row.qty)+(this.inventory.get(key)?.qty||0),100000)})}const valid=new Map(this.bodies.filter(b=>b.solid).flatMap(b=>miningNodes(b).map(n=>[n.id,n])));for(const id of Array.isArray(data.depleted)?data.depleted:[])if(valid.has(id)||this.bodies.some(b=>treeFromId(id,b)))this.depleted.add(id);for(const entry of Array.isArray(data.damage)?data.damage:[]){if(!Array.isArray(entry)||entry.length!==2)continue;const [id,hp]=entry;if((valid.has(id)||this.bodies.some(b=>treeFromId(id,b)))&&Number.isFinite(hp)&&hp>0&&hp<(valid.get(id)?.hp||TREE_HP))this.damage.set(id,hp)};for(const p of this.placements)if(p.type==='tnt'&&Number.isFinite(p.fuse))p.fuse=Math.max(0,Math.min(4,p.fuse));for(const p of this.placements)if(p.type==='door'){p.yaw=Number.isFinite(p.yaw)?Math.round(p.yaw/(Math.PI/2))*Math.PI/2:0;p.open=p.open===true}this.loadVillages(data);this.repairMounts();}
 changed(geometry=true){this.worldRevision++;if(geometry)this.placementRevision++;this.onChange()}
 loadVillages(){this.villages.clear();this.residentVillages.clear();this.removedVillageBlocks.clear();this.openVillageDoors.clear()}
 discoverVillages(){return false}
 rememberRemoved(ids){for(const p of this.placements)if(ids.has(p.id)&&p.origin==='village')this.removedVillageBlocks.add(p.id)}
 repairMounts(){const keep=[];for(const p of this.placements){if(p.type==='ladder'||p.type==='torch'){let mount=validMount(p.type,p,p.mount,this.placements,p.body)?{support:p.mount.support,face:[...p.mount.face]}:inferMount(p.type,p,this.placements);if(p.type==='ladder'&&!mount){this.add('ladder',1);continue}if(p.type==='torch'&&!mount&&Math.abs(p.y-ground(p.x,p.z)-.5)>.05){this.add('torch',1);continue}p.mount=mount}keep.push(p)}this.placements=keep}
 serialize(){return {villages:[...this.villages],removedVillageBlocks:[...this.removedVillageBlocks],villageDoors:[...this.openVillageDoors],placements:this.placements.filter(p=>p.origin!=='village'),fp:this.fp,rc:this.rc,cycle:this.cycle,visited:[...this.visited],inventory:[...this.inventory.values()],depleted:[...this.depleted],damage:[...this.damage]}}
 get toolKind(){return this.equipped==='pickaxe'?'pickaxe':byId.get(this.held?.type)?.kind}
 count(type){return [...this.inventory.values()].filter(r=>r.type===type).reduce((n,r)=>n+r.qty,0)}
 add(type,qty){const key='Earth|'+type,row=this.inventory.get(key)||{key,body:'Earth',type,qty:0};row.qty+=qty;this.inventory.set(key,row);return key}
 take(type,qty){if(this.count(type)<qty)return false;for(const [key,r] of this.inventory){if(r.type!==type)continue;const n=Math.min(qty,r.qty);r.qty-=n;qty-=n;if(!r.qty){this.inventory.delete(key);this.selected.delete(key);if(this.equipped===key)this.equipped=null}if(!qty)break}return true}
 craft(id,buy=false){const d=CRAFTS.find(d=>d.id===id);if(!d)return false;if(d.kind!=='block'&&this.count(id))return false;if(buy){if(this[d.currency]<d.buy)return false;this[d.currency]-=d.buy}else{if(Object.entries(d.ingredients).some(([t,n])=>this.count(t)<n))return false;for(const [t,n] of Object.entries(d.ingredients))this.take(t,n)}this.add(id,buy?(d.bundle||1):d.output);this.changed();return true}
 place(body,pos,onFoot,mount=null){if(!onFoot||!body?.solid||this.toolKind!=='block'||this.placements.filter(p=>p.origin!=='village').length>=4096)return false;if(this.placements.some(p=>p.body===body.id&&Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z)<.8))return false;const type=this.held.type;if(type==='door'){const box=blockBounds({...pos,type,yaw:mount?.yaw||0});if(this.placements.some(p=>{if(p.body!==body.id)return false;const b=blockBounds(p);return b.max.x>box.min.x+.01&&b.min.x<box.max.x-.01&&b.max.y>box.min.y+.01&&b.min.y<box.max.y-.01&&b.max.z>box.min.z+.01&&b.min.z<box.max.z-.01}))return false}if(this.placements.some(p=>p.body===body.id&&p.type==='door'&&Math.abs(pos.x-p.x)<.8&&Math.abs(pos.z-p.z)<.8&&pos.y>p.y&&pos.y<p.y+1.8))return false;if(type==='ladder'&&!validMount(type,pos,mount,this.placements,body.id))return false;if(type==='torch'&&!(validMount(type,pos,mount,this.placements,body.id)||!mount&&Math.abs(pos.y-ground(pos.x,pos.z)-.5)<.05))return false;if(!this.take(type,1))return false;this.placements.push({...(type==='door'?{yaw:mount?.yaw||0,open:false}:{}),mount:(type==='ladder'||type==='torch')&&mount?{support:mount.support,face:[...mount.face]}:null,type,body:body.id,x:pos.x,y:pos.y,z:pos.z,id:Date.now().toString(36)+Math.random().toString(36).slice(2,7)});this.changed();return true}
 toggleDoor(id,body,eye,onFoot){const p=this.placements.find(p=>p.id===id);if(!canToggleDoor(p,body,eye,onFoot)||doorObstructed(p,this.placements,eye))return false;p.open=!p.open;this.changed();return true}
 igniteTNT(id,body,eye,onFoot){const p=this.placements.find(p=>p.id===id);if(!onFoot||!body?.solid||p?.body!==body.id||p.type!=='tnt'||this.held?.type!=='torch'||Number.isFinite(p.fuse))return false;const b=blockBounds(p),distance=Math.hypot(eye.x-Math.max(b.min.x,Math.min(b.max.x,eye.x)),eye.y-Math.max(b.min.y,Math.min(b.max.y,eye.y)),eye.z-Math.max(b.min.z,Math.min(b.max.z,eye.z)));if(distance>5)return false;p.fuse=4;this.onFuseTick(p);this.changed();return true}
 detonateTNT(id){const source=this.placements.find(p=>p.id===id&&p.type==='tnt'&&Number.isFinite(p.fuse));if(!source)return null;const radius=6,pos=V(source.x,source.y,source.z),body=this.bodies.find(b=>b.id===source.body);if(!body)return null;const removed=new Set([id]);for(const p of this.placements){if(p.body!==source.body||p.id===id||pos.distanceTo(V(p.x,p.y,p.z))>radius)continue;if(p.type==='tnt'){p.fuse=Math.min(Number.isFinite(p.fuse)?p.fuse:4,.6);continue}removed.add(p.id)}let changed=true;while(changed){changed=false;for(const p of this.placements)if(p.body===source.body&&!removed.has(p.id)&&['torch','ladder'].includes(p.type)&&removed.has(p.mount?.support)){removed.add(p.id);changed=true}}let returned=0;for(const p of this.placements)if(p.id!==id&&removed.has(p.id)){this.add(p.type,1);returned++}this.rememberRemoved(removed);this.placements=this.placements.filter(p=>!removed.has(p.id));let damaged=0,collected=0;for(const n of this.nodes(body)){const distance=pos.distanceTo(n.pos);if(!n.hp||distance>radius)continue;const hp=Math.max(0,n.hp-Math.max(30,Math.round(180*(1-distance/radius))));damaged++;if(hp)this.damage.set(n.id,hp);else{this.damage.delete(n.id);this.depleted.add(n.id);const key=body.id+'|'+n.type,row=this.inventory.get(key)||{key,body:body.id,type:n.type,qty:0};row.qty++;this.inventory.set(key,row);collected++}}const result={body:body.id,pos,radius,returned,damaged,collected};this.changed();this.onBlast(result);return result}
 reclaim(id,onFoot){if(!onFoot||this.toolKind!=='shovel')return false;const i=this.placements.findIndex(p=>p.id===id);if(i<0||Number.isFinite(this.placements[i].fuse))return false;const removed=new Set([id]);let changed=true;while(changed){changed=false;for(const p of this.placements)if(!removed.has(p.id)&&(p.type==='ladder'||p.type==='torch')&&removed.has(p.mount?.support)){removed.add(p.id);changed=true}}const blocks=this.placements.filter(p=>removed.has(p.id));this.rememberRemoved(removed);this.placements=this.placements.filter(p=>!removed.has(p.id));for(const block of blocks)this.add(block.type||'concrete-gray',1);this.changed();return true}
 definition(id){return byId.get(id)}
 nodes(body){return miningNodes(body).map(n=>({...n,hp:this.depleted.has(n.id)?0:this.damage.get(n.id)??n.maxHp}))}
 get total(){return [...this.inventory.values()].reduce((sum,r)=>sum+r.qty,0)}
 get held(){return this.inventory.get(this.equipped)}
 equip(key){if(key!=='pickaxe'&&!this.inventory.has(key))return false;this.equipped=this.equipped===key?null:key;this.changed();return true}
 select(key){if(!this.inventory.has(key)||byId.get(this.inventory.get(key).type).kind)return;this.selected.has(key)?this.selected.delete(key):this.selected.add(key);this.onChange()}
 visit(body){if(!body||!this.bodies.some(b=>b.id===body.id)||this.visited.has(body.id))return 0;this.visited.add(body.id);this.rc+=EXPLORATION_RC;this.changed();return EXPLORATION_RC}
 quote(target,system,position){return warpQuote(target,system,position)}
 payWarp(target,system,position){const cost=this.quote(target,system,position);if(this.fp<cost.fp||this.rc<cost.rc)return {ok:false,message:'Warp needs '+cost.fp+' FP'+(cost.rc?' + '+cost.rc+' RC':'')+' · sell minerals at Earth'};this.fp-=cost.fp;this.rc-=cost.rc;this.changed();return {ok:true,...cost}}
 tick(dt){this.cooldown=Math.max(0,this.cooldown-dt);this.swing=Math.max(0,this.swing-dt);const due=[];for(const p of this.placements)if(p.type==='tnt'&&Number.isFinite(p.fuse)){const previous=p.fuse;p.fuse=Math.max(0,p.fuse-dt);if(p.fuse>1e-8&&Math.ceil(p.fuse-1e-8)<Math.ceil(previous-1e-8))this.onFuseTick(p);if(p.fuse<=1e-8)due.push(p.id)}for(const id of due)this.detonateTNT(id)}
 hit(nodeId,body,eye,onFoot){if(this.toolKind!=='pickaxe')return {ok:false,reason:'Hold your pickaxe to mine'};if(!onFoot||!body?.solid||this.cooldown>0)return {ok:false,reason:'Leave your ship to mine a mineral'};this.cooldown=.42;this.swing=.36;const n=this.nodes(body).find(n=>n.id===nodeId);if(!n||!n.hp||eye.distanceTo(n.pos)>REACH)return {ok:false,reason:'Move within 6 m of a mineral',swing:true};const hp=Math.max(0,n.hp-(byId.get(this.held?.type)?.damage||25));if(hp){this.damage.set(n.id,hp);this.changed(false);return {ok:true,hp,node:n}}this.damage.delete(n.id);this.depleted.add(n.id);const key=body.id+'|'+n.type,row=this.inventory.get(key)||{key,body:body.id,type:n.type,qty:0};row.qty++;this.inventory.set(key,row);this.changed(false);return {ok:true,hp:0,node:n,collected:true}}
 tree(id,body){const n=treeFromId(id,body);return n?{...n,hp:this.depleted.has(id)?0:this.damage.get(id)??TREE_HP}:null}
 cutTree(id,body,eye,onFoot,random=Math.random){if(this.toolKind!=='saw')return {ok:false,reason:'Hold a saw to cut trees'};if(!onFoot||!body?.solid)return {ok:false,reason:'Leave your ship to cut trees'};if(this.cooldown>0)return {ok:false};this.cooldown=.42;this.swing=.36;const n=this.tree(id,body);if(!n||!n.hp||eye.distanceTo(n.pos)>TREE_REACH)return {ok:false,swing:true,reason:'Click a tree within 6 m'};const hp=Math.max(0,n.hp-(byId.get(this.held?.type)?.damage||25));if(hp){this.damage.set(id,hp);this.changed();return {ok:true,hp,node:n}}this.damage.delete(id);this.depleted.add(id);this.treeRevision++;const qty=4+Math.min(4,Math.max(0,Math.floor(random()*5)));this.add('tree-log',qty);this.changed();return {ok:true,hp:0,node:n,collected:true,qty}}
 canSell(surface,crew){return surface.active&&surface.body.name==='Earth'&&crew.onFoot&&crew.pos.distanceTo(TRADER)<=10}
 preview(keys=this.selected){let count=0,fp=0,rc=0;for(const key of new Set(keys)){const r=this.inventory.get(key);if(r&&!byId.get(r.type).kind){count+=r.qty;fp+=r.qty*byId.get(r.type).fp;rc+=r.qty*(byId.get(r.type).rc??2)}}return {count,fp,rc}}
 sell(keys,surface,crew){if(!this.canSell(surface,crew))return {ok:false,message:'Walk to the Earth Trade building (within 10 m)'};const result=this.preview(keys);if(!result.count)return {ok:false,message:'Select minerals to sell'};for(const key of new Set(keys)){if(byId.get(this.inventory.get(key)?.type)?.kind)continue;this.inventory.delete(key);this.selected.delete(key);if(this.equipped===key)this.equipped=null}this.fp+=result.fp;this.rc+=result.rc;const respawn=![...this.inventory.values()].some(r=>!byId.get(r.type).kind);if(respawn){this.damage.clear();this.depleted.clear();this.cycle++}this.changed();return {ok:true,...result,respawn}}
}
