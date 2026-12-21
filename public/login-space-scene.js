import * as T from './vendor/three.module.js';
import {bodies} from './catalog.js';
import {makeWorld,makeShip,glow} from './visuals.js';
import {updateStarEffects} from './star-effects.js';
import {ShipFlightEffects} from './ship-flight-effects.js?v=182';
import {entryLayout,dragAngle} from './entry-backdrop.js';
import {gameLifecycle} from './game-lifecycle.js?v=290';

const TAU=Math.PI*2;
const SKY_ART='./arrival.webp';
export function createLoginScene(root){
 const doc=root.ownerDocument,win=doc.defaultView;
 const mobile=win.matchMedia('(pointer: coarse)').matches;
 const renderer=new T.WebGLRenderer({alpha:false,antialias:!mobile,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;
 const canvas=renderer.domElement;
 canvas.className='entryBackdrop';canvas.setAttribute('aria-hidden','true');
 const hit=doc.createElement('div');hit.className='entryBackdropDrag';hit.setAttribute('aria-hidden','true');
 root.prepend(hit,canvas);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,120);
 camera.position.z=24;
 scene.background=new T.Color(0x02040a);
 const sky=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xffffff,depthWrite:false,toneMapped:false}));
 sky.position.z=-45;sky.renderOrder=-100;scene.add(sky);
 const light=new T.DirectionalLight(0xfff4de,2.35);
 light.position.set(7,8,14);scene.add(light,new T.AmbientLight(0xcbdfff,1.1));
 const owned=new Set(),loader=new T.TextureLoader();
 let disposed=false,elapsed=0,last=null,ready=false,shipReady=false,skyReady=false,worldReady=0;
 const load=(url,done)=>{
  const map=loader.load(url,value=>{if(disposed){value.dispose();return}done(value)},undefined,()=>{if(!disposed)console.warn('Login texture unavailable:',url)});
  map.colorSpace=T.SRGBColorSpace;owned.add(map);return map;
 };
 const heightAt=z=>2*(camera.position.z-z)*Math.tan(T.MathUtils.degToRad(camera.fov/2));
 const place=(obj,p,z)=>{const h=heightAt(z);obj.position.set((p.x-.5)*h*camera.aspect,(.5-p.y)*h,z)};
 function world(name){
  // Clone catalog data: the shared factory assigns clouds to the descriptor.
  const data={...bodies.find(b=>b.name===name),r:1};
  const mesh=makeWorld(data,1);mesh.name='Login '+name;
  scene.add(mesh);
  if(data.clouds?.material.map)owned.add(data.clouds.material.map);
  if(name!=='Sun')load('./textures/'+data.texture,map=>{
   mesh.material.map=map;mesh.material.color.set(0xffffff);mesh.material.needsUpdate=true;worldReady++;
  });
  return {mesh,data};
 }
 const earth=world('Earth'),moon=world('Moon'),sun=world('Sun');
 const rig=makeShip();rig.ship.name='Login SolarFlare';scene.add(rig.ship);
 rig.ship.visible=false;rig.ship.rotation.set(.13,-1.79,.02,'YXZ');
 const trails=new ShipFlightEffects(rig,scene,{trailOnly:true});
 const origin=new T.Vector3(),direction=new T.Vector3(),shipBase=new T.Vector3();
 const points=mobile?28:56,particles=[];
 const particleGeo=new T.BufferGeometry(),positions=new Float32Array(points*3);
 particleGeo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 const sparks=new T.Points(particleGeo,new T.PointsMaterial({map:glow,color:0x9eeaff,size:.22,transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false}));
 sparks.frustumCulled=false;sparks.visible=false;rig.exhaust.add(sparks);
 for(let i=0;i<points;i++)particles.push({phase:i/points,side:i%2?1:-1,x:Math.sin(i*8.1),y:Math.cos(i*5.4),speed:.7+(i%7)*.09});
 let modelWidth=1,modelHeight=1,modelCenter=new T.Vector3(),target={x:0,y:0},current={x:0,y:0},drag=null;
 function disposeTree(tree){
  tree.traverse(o=>{o.geometry?.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials)m?.dispose()});
 }
 function resize(){
  const w=root.clientWidth||win.innerWidth,h=root.clientHeight||win.innerHeight;
  if(!w||!h)return;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const layout=entryLayout(camera.aspect);
  for(const [body,key,z] of [[earth,'earth',0],[moon,'moon',-6],[sun,'sun',-12]]){
   const p=layout[key],height=heightAt(z);
   place(body.mesh,p,z);
   const r=p.diameter*height/2;
   body.mesh.scale.setScalar(r/(key==='sun'?body.mesh.userData.renderRadius:1));
  }
  place(rig.ship,layout.ship,7);shipBase.copy(rig.ship.position);
  const shipHeight=heightAt(7),scale=Math.min(layout.ship.width*shipHeight/modelWidth,layout.ship.height*shipHeight/modelHeight);
  rig.ship.scale.setScalar(scale);
  rig.model.position.copy(modelCenter).negate();
  rig.exhaust.position.copy(rig.model.position);
  const size=heightAt(sky.position.z)*Math.hypot(camera.aspect,1)*1.28;
  const a=sky.material.map?.image?.width/sky.material.map?.image?.height||16/9;
  // The reference is a flat photograph, not a 360 panorama. An overscanned
  // rotating sky plane preserves it without stretching, seams or exposed edges.
  sky.scale.set(size*Math.max(1,a),size*Math.max(1,1/a),1);
  renderer.setPixelRatio(Math.min(win.devicePixelRatio||1,mobile?1.15:1.5,1920/w,1080/h));
  renderer.setSize(w,h,false);
  trails.samples.length=0;origin.set(0,0,0);
 }
 load(SKY_ART,map=>{sky.material.map=map;sky.material.needsUpdate=true;skyReady=true;resize()});
 rig.ready.then(ok=>{
  if(disposed){disposeTree(rig.ship);return}
  if(!ok)return; // Never reveal the temporary fallback hull.
  const savedRotation=rig.ship.rotation.clone();
  rig.ship.position.set(0,0,0);rig.ship.rotation.set(0,0,0);rig.ship.scale.setScalar(1);
  rig.ship.updateMatrixWorld(true);
  new T.Box3().setFromObject(rig.model).getCenter(modelCenter);
  rig.model.position.copy(modelCenter).negate();
  rig.ship.rotation.copy(savedRotation);rig.ship.updateMatrixWorld(true);
  const oriented=new T.Box3().setFromObject(rig.model);
  modelWidth=oriented.max.x-oriented.min.x;modelHeight=oriented.max.y-oriented.min.y;
  shipReady=true;rig.ship.visible=true;sparks.visible=true;resize();
 });
 resize();
 const resetDrag=()=>{const id=drag?.id;drag=null;if(id!==undefined&&hit.hasPointerCapture?.(id))hit.releasePointerCapture(id)};
 const down=e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...target}};
  hit.setPointerCapture?.(e.pointerId);
 };
 const move=e=>{if(drag?.id===e.pointerId)target=dragAngle(drag.start,e.clientX-drag.x,e.clientY-drag.y)};
 const up=e=>{if(drag?.id===e.pointerId)resetDrag()};
 hit.addEventListener('pointerdown',down);hit.addEventListener('pointermove',move);
 hit.addEventListener('pointerup',up);hit.addEventListener('pointercancel',up);hit.addEventListener('lostpointercapture',up);
 const render=time=>{
  if(disposed||root.hidden||renderer.getContext().isContextLost())return;
  if(mobile&&last!==null&&time-last<30)return;
  const dt=last===null?1/60:Math.min(.067,(time-last)/1000);last=time;elapsed+=dt;
  const ease=1-Math.exp(-12*dt);
  current.x+=(target.x-current.x)*ease;current.y+=(target.y-current.y)*ease;
  camera.rotation.set(-current.y,-current.x,0,'YXZ');camera.updateMatrixWorld();
  earth.mesh.rotation.y=1.1+elapsed*TAU/90;
  if(earth.data.clouds)earth.data.clouds.rotation.y=elapsed*TAU/170;
  moon.mesh.rotation.y=elapsed*TAU/110;
  sky.rotation.z=elapsed*TAU/240;
  updateStarEffects(sun.mesh,elapsed*.085);
  if(shipReady){
   rig.ship.position.copy(shipBase);rig.ship.position.y+=Math.sin(elapsed*1.55)*.12;
   rig.ship.rotation.set(.13+Math.sin(elapsed*1.1)*.035,-1.79+Math.sin(elapsed*.8)*.045,.02+Math.sin(elapsed*1.3)*.025,'YXZ');
   rig.ship.updateMatrixWorld(true);
   for(const [i,flame] of rig.flames.entries()){flame.visible=true;flame.scale.z=1.6+.22*Math.sin(elapsed*19+i*1.7);flame.material.opacity=.68+.12*Math.sin(elapsed*24+i)}
   for(const [i,engine] of rig.engines.entries()){engine.visible=true;engine.material.opacity=.78+.13*Math.sin(elapsed*16+i)}
   // Simulate forward travel in a moving origin while the ship stays on screen.
   direction.set(0,0,-1).applyQuaternion(rig.ship.quaternion);
   origin.addScaledVector(direction,dt*15);
   trails.updateTrails(dt,elapsed,{origin,camera,quality:'High',mobile,eligible:true,target:1,boost:true,trailScene:scene});
   for(let i=0;i<points;i++){const p=particles[i],age=(p.phase+elapsed*p.speed)%1,spread=.12+age*.42;positions[i*3]=p.side*.7+p.x*spread;positions[i*3+1]=-.58+p.y*spread;positions[i*3+2]=4.2+age*8;}
   particleGeo.attributes.position.needsUpdate=true;
  }
  renderer.render(scene,camera);
  if(!ready&&skyReady&&worldReady===2&&shipReady){ready=true;canvas.classList.add('ready')}
 };
 const loop=gameLifecycle(win,doc).frameLoop('login space scene',render,()=>{last=null;resetDrag()});
 const contextLost=e=>{e.preventDefault();last=null;canvas.classList.remove('ready')};
 const contextRestored=()=>{ready=false;last=null;resize()};
 canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
 win.addEventListener('resize',resize);
 loop.start();
 return {dispose(){
  if(disposed)return;disposed=true;loop.dispose();resetDrag();win.removeEventListener('resize',resize);
  trails.disposeTrails();disposeTree(scene);for(const map of owned)map.dispose();
  // Shared model/glow/stellar maps remain valid for the gameplay renderer.
  canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);
  renderer.dispose();renderer.forceContextLoss();canvas.remove();hit.remove();
 }};
}
