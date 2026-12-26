import assert from 'node:assert/strict';
import {bodies} from '../public/catalog.js';
import {Flight} from '../public/flight.js';
import {SurfaceSession} from '../public/surface.js';
const fills=[],ctx=new Proxy({createRadialGradient(){return {addColorStop(){}}},fillRect(...args){fills.push({alpha:this.globalAlpha,args})}},{get:(o,k)=>o[k]??(()=>{})});globalThis.document={createElement(){return {width:0,height:0,setAttribute(){},getContext(){return ctx}}},body:{append(){}}};globalThis.innerWidth=1000;globalThis.innerHeight=600;
const {SurfaceView}=await import('../public/surface-view.js?v=103');
const s=new SurfaceSession(new Flight(bodies)),view=new SurfaceView(s,[]);
const clock=view.environment;
clock.running=false;
clock.dayMinutes=2;
for(const name of ['Earth','Mars','Moon','Venus','Titan','Hourglass','TRAPPIST-1 e']){
 const b=bodies.find(b=>b.name===name);
 s.enter(b,true);view.build();
 for(const hour of [0,6,12,18,23]){
  clock.hour=hour;
  for(const h of [0,1500,2500,3200,s.exitHeight-100]){
   s.pos.y=s.floor+h;
   clock.step(.25);view.update(0,{},0);
   const state=s.orbitLight||s.earthEnvironment;
   assert.equal(state.hour,hour);
   assert.equal(s.earthSkyRotation,(hour-6)/24*Math.PI*2);
   if(view.earthSky){
    const m=view.earthSky.material;
    assert.equal(m.uniforms.skyRotation.value,s.earthSkyRotation);
    assert.equal(m.fragmentShader.split('texture2D(stars').length-1,1);
   }
   if(hour===0||hour===12)assert.equal(state.day,hour===12?1:0);
  }
 }
 clock.running=true;clock.step(.5);view.update(.5,{},.5);
 assert(Math.abs((s.orbitLight||s.earthEnvironment).hour-23.1)<.00001);
 clock.running=false;
}
console.log('PASS shared pause, manual hour, cycle length and altitude-independent rotation on seven bodies');
