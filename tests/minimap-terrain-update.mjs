import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {bodies} from '../public/catalog.js';
import {Economy,minerals} from '../public/economy.js';
import {biomeCell,biomeColor,earthBiome,BIOME_SPACING,biomeDestination} from '../public/earth-biomes.js';
import {settlementSites,settlementBlocks,settlementContains} from './legacy-settlements.mjs';
import {MapRaster,mapStructures,minimapMarkers,MAP_ZOOM_MAX,hudRangeTarget} from '../public/minimap.js';
const earth=bodies.find(b=>b.name==='Earth'),e=new Economy(bodies),sites=settlementSites(earth);
assert.deepEqual(sites.map(s=>s.id),['Earth@village:near-pad','Earth@village:-9:-3','Earth@village:-4:14','Earth@village:-12:13','Earth@village:13:-4','Earth@village:3:-17','Earth@village:7:10','Earth@village:7:17','Earth@village:-16:-1','Earth@village:5:-10','Earth@village:14:13'],'existing villages and saved edits retain their identities');
const offsets=[];for(let z=-4;z<=4;z++)for(let x=-4;x<=4;x++){const c=biomeCell(x,z);offsets.push(Math.abs(c.x-x*BIOME_SPACING));assert.deepEqual(biomeCell(x,z),c);for(const px of [(x+.5)*BIOME_SPACING]){const a=biomeColor(px-.001,c.z),b=biomeColor(px+.001,c.z);assert(a.distanceTo? a.distanceTo(b)<.01:Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b)<.01,'no color seams at old grid boundaries')}}assert(offsets.filter(n=>n>50).length>30,'biome centers no longer form near-straight rows');assert.equal(earthBiome(0,0).name,'Plains');
for(const key of ['forest','desert','tundra','alpine']){const c=biomeDestination(key);assert(earthBiome(c.x,c.z).name!=='Plains')}
for(const m of minimapMarkers(earth,e,{x:0,z:0}).filter(m=>m.kind==='biome'))assert.equal(m.name,earthBiome(m.x,m.z).name);
for(const body of bodies.filter(b=>b.solid)){const nodes=minerals(body);assert.equal(nodes.length,24);for(const n of nodes.filter(n=>n.type==='gold'||n.type==='emerald')){assert(!n.villageOnly&&!n.settlement);assert(Number.isFinite(n.pos.y))}}
const node=e.nodes(earth).find(n=>n.type==='gold'||n.type==='emerald');while(!e.depleted.has(node.id)){e.tick(.5);assert(e.hit(node.id,earth,node.pos,true).ok)}const saved=new Economy(bodies,e.serialize());assert.equal(saved.nodes(earth).find(n=>n.id===node.id).hp,0);assert.equal(saved.count(node.type),1);assert(!saved.hit(node.id,earth,node.pos,true).ok);
const site=sites[0];e.discoverVillages(earth,site);assert(!mapStructures(earth,e).some(p=>p.origin==='village'));
const ops=[],ctx=new Proxy({drawImage(){},fillRect(...a){ops.push(a)},stroke(){ops.push('road')}},{get:(o,k)=>o[k]||(()=>{})}),canvas={width:256,height:256,getContext:()=>ctx},doc={createElement:()=>({width:0,height:0,getContext:()=>ctx})},view=new MapRaster(canvas,doc,true),origin={x:site.x,z:site.z},q=new T.Quaternion();view.draw(earth,e,origin,48,origin,q);const builds=view.structureBuilds,paints=view.terrainPaints;view.draw(earth,e,origin,48,origin,q);assert.equal(view.structureBuilds,builds,'frame checks reuse roof geometry when unchanged');assert(ops.includes('road'));
e.placements.push({id:'map-test',type:'concrete-red',body:earth.id,x:site.x+12,y:20,z:site.z+8});e.changed();view.draw(earth,e,origin,48,origin,q);assert(view.structures.some(p=>p.id==='map-test'));assert.equal(view.structureBuilds,builds+1);assert.equal(view.terrainPaints,paints,'building updates do not repaint terrain');e.placements=e.placements.filter(p=>p.id!=='map-test');e.changed();view.draw(earth,e,origin,48,origin,q);assert(!view.structures.some(p=>p.id==='map-test'));
e.discoverVillages(earth,{x:10000,z:10000},1);view.draw(earth,e,origin,48,origin,q);assert(!view.structures.some(p=>p.origin==='village'));
assert.equal(MAP_ZOOM_MAX*2,1966);assert.equal(hudRangeTarget({altitude:0},{onFoot:true},0)*2,86);assert.equal(hudRangeTarget({altitude:5000},{onFoot:false},500)*2,115);
console.log('PASS biome map, rare ore persistence, village-free structures and zoom');
