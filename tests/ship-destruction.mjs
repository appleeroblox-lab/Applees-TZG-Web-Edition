import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three.module.js';
import {modelFromData} from '../public/models.js';
import {destructionCamera,fracture,respawnAtEarth,remoteBreakup} from '../public/ship-destruction.js';
import {bodies,earth} from '../public/catalog.js';
import {Flight} from '../public/flight.js';
import {SurfaceSession} from '../public/surface.js';

const model=modelFromData(JSON.parse(readFileSync(new URL('../public/models/player-ship.json',import.meta.url))));
const original=[...model.children],gear=new T.Group(),exhaust=new T.Group();
gear.visible=false;
for(let i=0;i<3;i++){
 const fx=fracture({model,gear,exhaust});
 const pieces=model.children.at(-1).children;
 assert(pieces.length>original.length);
 assert(original.every(o=>!o.visible));
 const origins=pieces.map(p=>p.position.clone());
 fx.update(.45);
 assert(pieces.every((p,j)=>p.position.distanceTo(origins[j])>1&&p.quaternion.w<1));
 fx.dispose();
 assert.deepEqual(model.children,original);
 assert(original.every(o=>o.visible)&&!gear.visible&&exhaust.visible);
}
const flight=new Flight(bodies),surface=new SurfaceSession(flight);
flight.system='Proxima';flight.vel.set(0,10,0);flight.throttle=1;
surface.vel.set(3,4,5);surface.remaining=4;surface.phase='countdown';
respawnAtEarth(flight,surface,earth,surface.enter.bind(surface));
assert.equal(surface.body.name,'Earth');
assert.equal(flight.system,'Sol');
assert.equal(surface.phase,'parked');
assert.equal(surface.remaining+surface.vel.length()+flight.vel.length()+flight.throttle,0);
assert(surface.requestLaunch());
console.log('PASS ship breakup, mesh restoration, Earth recovery and launch');

const ship=new T.Group();
ship.add(model,gear,exhaust);
const observer=remoteBreakup({model,gear,exhaust,ship},new T.Texture());
observer.update(.6);
assert(ship.children.at(-1).isSprite&&ship.children.at(-1).scale.x>0);
assert(original.every(o=>!o.visible));
observer.dispose();
assert.deepEqual(model.children,original);assert.equal(ship.children.length,3);
console.log('PASS observer breakup, flash and cleanup without pilot UI');

const liveCamera=new T.PerspectiveCamera(72,1.7,.025,180000000);
liveCamera.userData.labelDepth={camera:liveCamera};
liveCamera.position.set(3,4,15);
const shot=destructionCamera(liveCamera);
assert(shot.position.equals(liveCamera.position));
assert.equal(shot.aspect,liveCamera.aspect);
assert.deepEqual(shot.userData,{});

for(const gravity of [0,1.62,9.81]){
 ship.rotation.set(.1,.4,-.3);
 model.rotation.x=Math.PI/2;
 const effect=remoteBreakup({model,gear,exhaust,ship},new T.Texture(),gravity);
 const piece=model.children.at(-1).children[0];
 const sample=t=>{effect.update(t);return piece.getWorldPosition(new T.Vector3())};
 const start=sample(0),mid=sample(.5),end=sample(1);
 const acceleration=end.clone().add(start).addScaledVector(mid,-2).multiplyScalar(4);
 assert(acceleration.distanceTo(new T.Vector3(0,-gravity,0))<1e-6);
 const speed=end.sub(start).addScaledVector(acceleration,-.5).length();
 assert(speed>=3.999&&speed<=11.001);
 effect.dispose();
}
console.log('PASS real-time observer motion with space, lunar and Earth gravity');
