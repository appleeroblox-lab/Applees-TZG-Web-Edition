import assert from 'node:assert/strict';
import * as T from '../public/vendor/three.module.js';
import {ShipBoost} from '../public/boost.js';
import {setSpeedCommand,holdVelocity,C_UNITS,speedLimit} from '../public/speed-control.js';
import {surfacePalette,terrainColor} from '../public/surface-palette.js';
import {starShineColor,glowRGBA} from '../public/star-colors.js';
import {createBlackHole,updateBlackHole} from '../public/black-hole-effects.js';
const boost=new ShipBoost();assert(boost.toggle());boost.step(1,false);assert.equal(boost.remaining,20);assert(boost.step(1,true));assert.equal(boost.remaining,19);for(let i=0;i<19;i++)boost.step(1,true);assert(!boost.active&&!boost.selected);assert.equal(boost.cooldown,3);assert(!boost.toggle());boost.step(2,false);assert.equal(boost.cooldown,1);boost.step(1,false);assert(boost.toggle());assert(boost.step(1,true));boost.toggle();assert.equal(boost.cooldown,3);assert(!boost.active);
const f={vel:new T.Vector3(),q:new T.Quaternion(),cruiseSpeed:100,maxSpeedC:150,throttle:0};holdVelocity(f,0,{z:1,boost:true},new T.Vector3(0,0,-1));assert.equal(f.vel.length(),150);holdVelocity(f,0,{z:1,boost:true},new T.Vector3(0,0,-1));assert.equal(f.vel.length(),150,'holding does not multiply speed every frame');holdVelocity(f,1,{},new T.Vector3(0,0,-1));assert.equal(f.vel.length(),150,'release retains achieved speed');setSpeedCommand(f,Infinity);assert.equal(f.cruiseSpeed,C_UNITS*50);holdVelocity(f,1,{z:1,boost:true},new T.Vector3(0,0,-1));assert.equal(f.vel.length(),C_UNITS*50);f.maxSpeedC=100;assert.equal(speedLimit(f),50*C_UNITS);assert.equal(setSpeedCommand(f,-1),0);assert.equal(speedLimit(f,true),450);
const gray=terrainColor({name:'Mercury'},0,0);assert(Math.max(gray.r,gray.g,gray.b)-Math.min(gray.r,gray.g,gray.b)<.03);assert.notDeepEqual(surfacePalette({name:'Io'}),surfacePalette({name:'Moon'}));assert.notDeepEqual(surfacePalette({name:'Europa'}),surfacePalette({name:'Callisto'}));assert.equal(starShineColor({name:'Sun'}).getHexString(),'fff3c4');assert.equal(starShineColor({name:'Proxima Centauri'}).getHexString(),'ff7051');assert(glowRGBA(starShineColor({name:'Sun'}),.5).includes('255,243,196'));
let sharedField;
for(const [index,name] of ['Sagittarius A*','M87*','Cygnus X-1','V404 Cygni','New black hole'].entries()){
 const r=220+index*100,body={name,r,pos:new T.Vector3(3,4,5)};
 const mesh=createBlackHole(body),disk=mesh.children[0];
 assert.equal(mesh.material.color.getHex(),0);
 assert.equal(mesh.geometry.parameters.radius,r);
 assert.equal(mesh.children.length,2);
 assert(disk.geometry.index.count>3000);
 disk.geometry.computeBoundingBox();
 const bounds=disk.geometry.boundingBox;
 assert(bounds.max.z>0&&bounds.min.z<0&&bounds.max.x>6*r);
 assert.equal(mesh.children[1].material.uniforms.time,disk.material.uniforms.time);
 assert.equal(disk.material,body.blackHoleMaterial);
 assert.equal(disk.material.depthWrite,false);
 assert.equal(disk.material.uniforms.radius.value,r);
 sharedField??=disk.material.uniforms.field.value;
 assert.equal(disk.material.uniforms.field.value,sharedField);
 updateBlackHole(body,12);
 assert.equal(body.blackHoleMaterial.uniforms.time.value,12);
 assert.equal(body.r,r);
 assert.deepEqual(body.pos.toArray(),[3,4,5]);
}
console.log('PASS: timed/armed/cancelled boost, cooldown, 1.5x non-compounding speed, retained release, 50c cruise / 50c boosted cap, Mercury gray and body palettes, colored stellar glare and all black-hole rigs.');

f.maxSpeedC=150;f.cruiseSpeed=150*C_UNITS;f.boostHeld=false;f.boostWindow=true;holdVelocity(f,0,{z:1,boost:true},new T.Vector3(0,0,-1));assert.equal(f.cruiseSpeed,50*C_UNITS,'boost reaches the 50c cap');holdVelocity(f,1,{z:1,boost:true},new T.Vector3(0,0,-1));assert.equal(f.cruiseSpeed,50*C_UNITS,'boost cannot exceed 50c');holdVelocity(f,1,{},new T.Vector3(0,0,-1));assert.equal(f.cruiseSpeed,50*C_UNITS,'coast retains speed while boost is active');f.boostWindow=false;holdVelocity(f,1,{},new T.Vector3(0,0,-1));assert.equal(f.cruiseSpeed,50*C_UNITS,'50c cap remains when boost expires');
