import assert from 'node:assert/strict';
import {C_UNITS,DEFAULT_MAX_C,BOOST_MAX_C,speedLimit} from '../public/speed-control.js';
import {Flight,V} from '../public/flight.js?v=100';
import {SurfaceSession} from '../public/surface.js?v=100';
import {bodies,earth} from '../public/catalog.js?v=100';
import {systemLayout} from '../public/atlas-3d.js?v=102';
import {skyProfile} from '../public/sky-profiles.js';
const star={name:'Star',type:'STAR',r:1,pos:V(-1e6,0,0),system:'Sol',solid:false};const f=new Flight([star]);f.speedHold=true;f.cruiseSpeed=0;f.pos.set(0,0,1000);f.q.identity();f.input.z=1;for(let i=0;i<600;i++)f.step(1/60);assert(f.cruiseSpeed>55&&f.cruiseSpeed<=C_UNITS*DEFAULT_MAX_C);const speed=f.vel.length();f.input.z=0;for(let i=0;i<300;i++)f.step(1/60);assert.equal(f.vel.length(),speed,'releasing thrust retains speed');f.input.z=-1;for(let i=0;i<2400;i++)f.step(1/60);assert.equal(f.vel.length(),0);assert.equal(f.cruiseSpeed,0,'decrease stops at zero');f.input.z=1;f.input.boost=true;
f.cruiseSpeed=100;
f.step(1/60);
assert(f.cruiseSpeed>150&&f.cruiseSpeed<155,'1.5x boost plus one frame of thrust');
for(let i=0;i<1200;i++){
 const cap=speedLimit(f,false,true);
 f.step(1/60);
 assert(f.cruiseSpeed<=cap,'boost stays within the local limit');
}
assert(f.cruiseSpeed<C_UNITS*DEFAULT_MAX_C,'the local cap is below 50c here');
f.pos.set(1e8,1e8,1e8);
for(let i=0;i<120;i++)f.step(1/60);
assert.equal(f.cruiseSpeed,C_UNITS*BOOST_MAX_C);f.boostWindow=true;f.input.z=0;f.step(1/60);assert.equal(f.vel.length(),C_UNITS*BOOST_MAX_C);f.input.brake=true;f.step(1/60);assert.equal(f.vel.length(),0);assert.equal(f.cruiseSpeed,0);
const sf=new Flight(bodies),s=new SurfaceSession(sf);sf.speedHold=true;s.enter(earth,true);s.requestLaunch();s.step(5);s.launchElapsed=null;sf.cruiseSpeed=45;sf.q.setFromAxisAngle(V(0,1,0),-Math.PI/2);const before=s.pos.clone();s.step(1/60,{z:1});assert(s.pos.x>before.x+.5,'surface thrust follows the model nose');assert(Math.abs(s.pos.z-before.z)<1e-8,'camera direction cannot alter surface thrust');const v=s.vel.length();for(let i=0;i<20;i++)s.step(1/60,{});assert(Math.abs(s.vel.length()-v)<1e-6,'local speed retained on release');s.step(1/60,{brake:true});assert.equal(s.vel.length(),v,'Stop is ignored inside bodies');
for(const sys of ['Sol','Proxima','Galaxy:Andromeda']){const rows=systemLayout(bodies,sys);assert(rows.length);assert(rows.every(r=>r.pos.toArray().every(Number.isFinite)));assert(rows.every(r=>r.b.system===sys))}assert.equal(skyProfile('Sol').kind,'photo');assert.equal(skyProfile('Galaxy:Andromeda').kind,'spiral');assert.equal(skyProfile('Galaxy:M87').kind,'elliptical');assert.equal(skyProfile('Galaxy:Large Magellanic Cloud').kind,'irregular');assert(bodies.filter(b=>b.candidate).length>=4);assert(bodies.find(b=>b.name==='Makemake').texture?.startsWith('roblox/'));assert(bodies.filter(b=>b.name!=='Moon').every(b=>b.texture!=='moon.jpg'));
console.log('PASS: retained forward speed, zero-bound decrease, boost cap, Stop, body-nose surface thrust, 3D system layouts, galaxy sky profiles, dwarf candidates and lunar-map reuse guard.');
