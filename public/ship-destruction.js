import * as T from './vendor/three.module.js';

// Split the material batches at Blender part boundaries. The original meshes
// and their shared paint materials stay intact for the next flight.
export function fracture({model,gear,exhaust},gravity=0){
 const debris=new T.Group(),pieces=[],hidden=[],center=new T.Vector3();
 model.updateWorldMatrix(true,true);
 const inverse=model.matrixWorld.clone().invert();
 new T.Box3().setFromObject(model).getCenter(center).applyMatrix4(inverse);
 // Convert world down into model space, including parked ships turned nose-up.
 const acceleration=new T.Vector3().setFromMatrixColumn(inverse,1).multiplyScalar(-gravity);
 model.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.userData.reentryShine)return;
  hidden.push(mesh);
  const geometry=mesh.geometry,position=geometry.attributes.position;
  const parts=mesh.userData.sourceParts;
  const ranges=parts?.length?parts:[{start:0,count:geometry.index?.count??position.count}];
  const local=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
  const stride=Math.ceil(ranges.length/16);
  for(let i=0;i<ranges.length;i+=stride){
   const {start}=ranges[i],last=ranges[Math.min(i+stride,ranges.length)-1];
   const count=last.start+last.count-start;
   if(!count)continue;
   const bounds=new T.Box3(),point=new T.Vector3();
   for(let j=start;j<start+count;j++)bounds.expandByPoint(point.fromBufferAttribute(position,geometry.index?geometry.index.getX(j):j));
   const origin=bounds.getCenter(new T.Vector3()).applyMatrix4(local);
   const slice=new T.BufferGeometry();
   for(const [name,attr] of Object.entries(geometry.attributes))slice.setAttribute(name,attr);
   slice.setIndex(geometry.index);slice.setDrawRange(start,count);
   const chunk=new T.Mesh(slice,mesh.material);
   chunk.applyMatrix4(local);chunk.position.sub(origin);
   const pivot=new T.Group();pivot.position.copy(origin);pivot.add(chunk);debris.add(pivot);
   const velocity=origin.clone().sub(center).addScaledVector(new T.Vector3().randomDirection(),1.4).normalize().multiplyScalar(4+Math.random()*7);
   pieces.push({pivot,chunk,origin,velocity,axis:new T.Vector3().randomDirection(),spin:1+Math.random()*3});
  }
 });
 for(const obj of [gear,exhaust])if(obj.visible)hidden.push(obj);
 hidden.forEach(obj=>obj.visible=false);model.add(debris);
 return {
  update(t){
   for(const {pivot,origin,velocity,axis,spin} of pieces){
    pivot.position.copy(origin).addScaledVector(velocity,t).addScaledVector(acceleration,.5*t*t);
    pivot.quaternion.setFromAxisAngle(axis,spin*t);
   }
  },
  dispose(){
   debris.removeFromParent();hidden.forEach(obj=>obj.visible=true);
   for(const {chunk} of pieces){
    // Shared attributes belong to the intact ship.
    chunk.geometry.attributes={};chunk.geometry.setIndex(null);chunk.geometry.dispose();
   }
  }
 };
}

function slideControls(){
 const animations=[];
 const controls=document.querySelectorAll('#flightRight,#flightPad,#flightGauge,#moveStick,#lookStick,#gearBar,#shipQuickActions,#surfacePanel,#launchCountdown,#walkTouch,#exploreControls,#surfaceMinimap,#hudDock,#freeCameraSpeed,#orbitZoom');
 for(const el of controls){
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height)continue;
  const edges=[[-r.right-24,0],[innerWidth-r.left+24,0],[0,-r.bottom-24],[0,innerHeight-r.top+24]];
  const [x,y]=['flightRight','surfacePanel'].includes(el.id)?edges[1]:edges.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
  animations.push(el.animate([{opacity:getComputedStyle(el).opacity},{translate:x+'px '+y+'px',opacity:0}],{duration:430,easing:'cubic-bezier(.5,0,.75,.35)',fill:'forwards'}));
 }
 return animations;
}

function fireball(canvas){
 const ctx=canvas.getContext('2d');
 const sparks=Array.from({length:100},()=>({a:Math.random()*Math.PI*2,s:.24+Math.random()*.76}));
 const clouds=Array.from({length:22},()=>({x:Math.random()-.5,y:Math.random()-.5,r:.2+Math.random()*.4}));
 const heat=ctx.createRadialGradient(0,0,0,0,0,1);
 for(const [at,c] of [[0,'#fffbd8'],[.24,'#ffbe49'],[.55,'#ff5619bb'],[1,'#b82d0000']])heat.addColorStop(at,c);
 return (t,x,y)=>{
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const size=Math.min(innerWidth,innerHeight)*.42;
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);
  ctx.globalCompositeOperation='lighter';
  for(const c of clouds){
   const radius=c.r*(1-Math.exp(-12*t));
   ctx.save();ctx.translate(c.x*t,c.y*t-t*t*.15);ctx.scale(radius,radius);
   ctx.globalAlpha=Math.max(0,1-t/(c.r+1))**3;
   ctx.fillStyle=heat;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  ctx.lineWidth=.006;ctx.strokeStyle='#ffbf59';ctx.globalAlpha=Math.max(0,1-t/2);
  ctx.beginPath();
  for(const {a,s} of sparks){
   const r=s*(1-Math.exp(-3*t))*1.6,dx=Math.cos(a),dy=Math.sin(a);
   ctx.moveTo(dx*r,dy*r);ctx.lineTo(dx*(r+.06*s),dy*(r+.06*s));
  }
  ctx.stroke();ctx.restore();
 };
}

// Gameplay cameras contain scene references and a cyclic label-depth cache.
// Copy only the lens and world position needed by the independent shot.
export function destructionCamera(camera){
 const eye=new T.PerspectiveCamera(60,camera.aspect,camera.near,camera.far);
 camera.getWorldPosition(eye.position);
 return eye;
}

export function beginDestruction({rig,camera,draw,reason,respawn,finish,playHit,playReveal,serverTimeLeft}){
 const overlay=document.createElement('div');
 overlay.id='shipLoss';
 overlay.innerHTML='<canvas aria-hidden="true"></canvas><div class="lossText" role="status" hidden><h2>Ship Destroyed</h2><p class="lossReason"></p><p>Respawning in <output>3</output>...</p></div>';
 const text=overlay.querySelector('.lossText'),counter=overlay.querySelector('output');
 text.querySelector('.lossReason').textContent=reason;
 const blast=fireball(overlay.querySelector('canvas')),animations=[];
 const eye=destructionCamera(camera),ship=rig.ship,visible=ship.visible;

 const origin=ship.getWorldPosition(new T.Vector3());
 const direction=eye.position.clone().sub(origin);
 if(direction.length()<6||direction.length()>36)direction.set(7,4,13).applyQuaternion(ship.quaternion);
 eye.up.set(0,1,0).applyQuaternion(camera.quaternion);
 const fragments=fracture(rig),start=performance.now();
 let shown=0,done=0,disposed=false;
 try{
  document.body.append(overlay);document.body.classList.add('shipDestroyed');
  ship.visible=true;
  animations.push(...slideControls());
  Promise.resolve(playHit?.()).then(node=>{if(disposed)node?.source.stop()}).catch(()=>{});
 }catch(error){restore();overlay.remove();throw error}
 const view=document.getElementById('lossGlass');
 // Keep the wash above the explosion and below the recovery message.
 if(view){
  overlay.insertBefore(view,text);
  view.style.zIndex='1';text.style.zIndex='2';text.style.position='relative';
 }
 let focus=null,reveal=null;

 function restoreModel(){
  if(disposed)return;
  disposed=true;fragments.dispose();ship.visible=visible;
 }
 function restore(){
  restoreModel();
  document.body.classList.remove('shipDestroyed');
  animations.splice(0).forEach(a=>a.cancel());
 }
 function close(){
  restore();
  if(view){document.body.append(view);view.style.zIndex=''}
  overlay.remove();finish();
 }
 return {close,frame(){
  const now=performance.now();
  const t=.045+Math.max(0,(now-start)/1000);
  if(done){if(now-done>=450)close();return}
  if(!focus&&view){
   // A translucent wash leaves the breakup visible. The stronger blur
   // arrives with the text and cue, independent of the canvas color grading.
   focus=view.animate([{opacity:0},{opacity:.76,offset:.48},{opacity:.87}],{duration:2300,easing:'ease-out',fill:'both'});
   animations.push(focus);
  }
  if(now-start<2300){
   const slow=.32*(1-Math.exp(-8*t))+.21*t;
   eye.position.copy(origin).addScaledVector(direction,1+.35*slow);
   eye.lookAt(origin);eye.updateMatrixWorld();
   fragments.update(slow);draw(eye);
   if(t>0)blast(t,innerWidth/2,innerHeight/2);
   if(t>1.65)overlay.querySelector('canvas').style.opacity=Math.max(0,(2.3-t)/.65);
   return;
  }
  if(!shown){
   shown=now;text.hidden=false;
   // Both effects start on the same document timeline tick.
   const fade={duration:180,easing:'ease-out',fill:'both'};
   reveal=text.animate([{opacity:0},{opacity:1}],fade);
   animations.push(reveal);
   if(view){
    const opacity=getComputedStyle(view).opacity;
    focus.cancel();
    focus=view.animate([{opacity},{opacity:1}],fade);
    animations.push(focus);
   }
   Promise.resolve(playReveal?.()).then(node=>{if(disposed)node?.source.stop()}).catch(()=>{});
   overlay.querySelector('canvas').hidden=true;
  }
  const left=serverTimeLeft?Math.min(3000,serverTimeLeft()):3000-(now-shown);
  const seconds=String(Math.max(1,Math.ceil(left/1000)));
  if(counter.textContent!==seconds)counter.textContent=seconds;
  if(left<=0){
   // Keep the server's recovery deadline. Reveal the restored scene underneath the text.
   done=now;
   const opacity=view&&getComputedStyle(view).opacity;
   restoreModel();focus?.cancel();reveal?.cancel();
   text.classList.add('leaving');
   if(view)animations.push(view.animate([{opacity},{opacity:0}],{duration:420,easing:'ease-out'}));
   respawn();
  }
 },get returning(){return !!done}};
}

// Destruction is a local recovery, never a paid warp or an account reset.
export function respawnAtEarth(flight,surface,earth,enterSurface){
 flight.system=earth.system;
 flight.landed=null;
 flight.event=null;
 surface.event=null;
 surface.body=null;
 enterSurface(earth,true);
}

// A spatial effect attached to a remote model. Never touches the local HUD or camera.
export function remoteBreakup(rig,glow,gravity=0){
 const fragments=fracture(rig,gravity);
 const flare=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff9b36,blending:T.AdditiveBlending,depthWrite:false}));
 rig.ship.add(flare);
 return {
  update(age){
   const t=Math.max(0,age);
   fragments.update(t);
   flare.scale.setScalar(22*(1-Math.exp(-18*t)));
   flare.material.opacity=Math.max(0,1-t/1.4)**2;
  },
  dispose(){fragments.dispose();flare.removeFromParent();flare.material.dispose()}
 };
}
