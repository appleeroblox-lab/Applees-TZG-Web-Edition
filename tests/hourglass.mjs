import assert from 'node:assert/strict';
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
 assert.equal(worlds.length,4);
 for(const body of worlds){
  assert(body.hasAtmosphere);
  const sky=surfaceSkyLayout({body,normal:new Vector3(0,1,0)},bodies);
  assert(sky.some(item=>item.body.name===system&&item.direction.y>0));
  if(body.type!=='MOON')assert(worlds.some(m=>m.parent===body.name));
 }
}
const water=profile(bodies.find(b=>b.name==='Hourglass'));
for(const [x,z] of [[0,0],[-37,-26],[-38,3]])assert(height(x,z,water)>SEA);
for(let a=0;a<360;a++)assert(height(150*Math.sin(a),150*Math.cos(a),water)<SEA);
const old=migrateSystems([...SYSTEM_ORDER.slice(0,12),'Blackholes']);
assert(canUnlockSystem('TON 618',old));
assert.deepEqual(migrateSystems(old),old);
const clock=new EarthEnvironment({hour:12});
const day=clock.sample().day;
clock.hour=0;
assert(clock.sample().day<day);
console.log('PASS Hourglass island, sea, host visibility, moons, clock and legacy progression');
