import assert from 'node:assert/strict';
import {SurfaceCollisions} from '../public/surface-collision.js';
import {selectBody} from '../public/drift/state.js';
import {hasAtmosphere} from '../public/atmospheric-flight.js';
import {bodies} from '../public/catalog.js';
import {surfaceSkyLayout} from '../public/surface-sky.js';
import {Vector3} from '../public/vendor/three.module.js';
import {SEA,profile,height} from '../public/drift/land.js';
import {SYSTEM_ORDER,migrateSystems,canUnlockSystem} from '../public/system-unlocks.js';
import {EarthEnvironment} from '../public/earth-environment.js';
const systems=SYSTEM_ORDER.slice(-5);
assert.equal(systems.at(-1),'TON 618');
assert(!bodies.some(b=>b.system==='Blackholes'));
for(const system of systems){
 const worlds=bodies.filter(b=>b.blackHoleHost===system);
 assert.equal(worlds.length,2);
 for(const body of worlds){
  assert.equal(hasAtmosphere(body),body.type!=='MOON');
  const sky=surfaceSkyLayout({body,normal:new Vector3(0,1,0)},bodies);
  assert(sky.some(item=>item.body.name===system&&item.direction.y>0));
  if(body.type!=='MOON')assert(worlds.some(m=>m.parent===body.name));
 }
}
const planet=bodies.find(b=>b.name==='Hourglass');
const water=selectBody(planet);
const ground=new SurfaceCollisions({body:planet,drift:water});
for(const distance of [150,500,1300]){
 const floor=height(distance,0,water);
 assert(SEA-floor<.5&&floor<SEA);
 assert.equal(ground.safeLanding(distance,0).x,distance);
 assert.equal(ground.floorAt(distance,0,0),floor);
}
for(const [x,z] of [[0,0],[-37,-26],[-38,3]])assert(height(x,z,water)>SEA);
for(let a=0;a<360;a++)assert(height(150*Math.sin(a),150*Math.cos(a),water)<SEA);
const old=migrateSystems([...SYSTEM_ORDER.slice(0,12),'Blackholes']);
assert.deepEqual(old,SYSTEM_ORDER.slice(0,12));
assert.deepEqual(migrateSystems(SYSTEM_ORDER,true),old);
assert.deepEqual(migrateSystems(SYSTEM_ORDER),SYSTEM_ORDER);
assert(!canUnlockSystem('TON 618',old));
for(let i=12;i<17;i++){
 const owned=SYSTEM_ORDER.slice(0,i);
 for(let j=i;j<17;j++)assert.equal(canUnlockSystem(SYSTEM_ORDER[j],owned),j===i);
}
assert.deepEqual(migrateSystems(old),old);
const clock=new EarthEnvironment({hour:12});
const day=clock.sample().day;
clock.hour=0;
assert(clock.sample().day<day);
console.log('PASS Hourglass island, sea, host visibility, moons, clock and legacy progression');
const {ambienceFor,ambienceFile}=await import('../public/sound.js');
for(const system of systems){
 const ship={system,bodies};
 assert.equal(ambienceFile(ambienceFor(null,ship)),ambienceFile('heat'));
 for(const body of bodies.filter(b=>b.blackHoleHost===system)){
  assert.equal(ambienceFor({active:true,body,altitude:5},ship),'spaceDeep');
 }
}
assert.equal(ambienceFor(null,{system:'Sol',bodies}),'space');
console.log('PASS Heat Zone music in black hole space and exoplanet audio on all ten surfaces');
