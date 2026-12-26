import {gradientSampler,paintColor,paintGradient} from './paint-gradient.js';
import {ReentryPlume} from './reentry-plume.js?v=182';
import * as T from './vendor/three.module.js';
import {entryEffects,hasAtmosphere,atmosphereAltitude} from './atmospheric-flight.js?v=168';
import {graphicsPolicy} from './graphics-policy.js?v=182';
const vertex=`varying vec3 vEntryNormal;varying vec3 vEntryPoint;`;
// Surface normals facing the velocity vector meet incoming air first. No hull edits.
export function plasmaShader(shader,uniforms){Object.assign(shader.uniforms,uniforms);shader.vertexShader=vertex+'\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvEntryNormal=normalize(mat3(modelMatrix)*normal);vEntryPoint=position;');shader.fragmentShader='uniform vec3 entryFlow;uniform float entryHeat;uniform float entryTime;varying vec3 vEntryNormal;varying vec3 vEntryPoint;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float facing=pow(max(0.,dot(normalize(vEntryNormal),normalize(entryFlow))),1.8);float ripple=.8+.2*sin(dot(vEntryPoint,vec3(8.,17.,11.))-entryTime*25.);vec3 plasma=mix(vec3(1.,.08,.005),vec3(1.,.65,.14),pow(facing,5.));outgoingLight+=plasma*facing*ripple*entryHeat*4.5;\n#include <opaque_fragment>`)}
export class ShipFlightEffects{
 constructor(rig,scene,{trailOnly=false}={}){this.rig=rig;this.scene=scene;this.uniforms={entryFlow:{value:new T.Vector3(0,0,-1)},entryHeat:{value:0},entryTime:{value:0},plasmaDetail:{value:1}};this.point=new T.Vector3();this.tip=new T.Vector3();this.delta=new T.Vector3();this.heat=0;this.shake=0;this.plume=trailOnly?null:new ReentryPlume(rig);this.groundDown=new T.Vector3(0,-1,0);this.shakeOffset=new T.Vector3();this.outerShells=[];this.localFlow=new T.Vector3();this.shells=[];this.opacity=0;this.samples=[];this.tips=rig.shipTrailTips||[new T.Vector3(-3.7,-.76,.9),new T.Vector3(3.7,-.76,.9)];this.positions=new Float32Array(64*12);this.alphas=new Float32Array(64*4);this.geometry=new T.BufferGeometry();this.geometry.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));this.geometry.setAttribute('alpha',new T.BufferAttribute(this.alphas,1).setUsage(T.DynamicDrawUsage));this.material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,uniforms:{strength:{value:0},trailTime:{value:0},trailColor:{value:new T.Color().setRGB(.92,.97,1)}},vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute float alpha;attribute vec3 stopTint;varying float trailAlpha;varying vec3 trailTint;void main(){trailAlpha=alpha;trailTint=stopTint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}',fragmentShader:'#include <logdepthbuf_pars_fragment>\nuniform float strength;uniform float trailTime;uniform vec3 trailColor;varying float trailAlpha;varying vec3 trailTint;void main(){\n#include <logdepthbuf_fragment>\nfloat age=1.-clamp(trailAlpha,0.,1.);float flow=1.+.22*age*sin(trailTime*14.-age*26.);gl_FragColor=vec4(trailColor*trailTint,trailAlpha*strength*flow);}'});this.trails=new T.LineSegments(this.geometry,this.material);this.trails.name='White wingtip trails';
 // The ocean is transparent and sorted by its tile center. Composite trails
 // after the water, with the ordinary depth test for hull and terrain.
 this.trails.userData.shipTrail=true;this.trails.renderOrder=1;this.trails.frustumCulled=false;this.trails.visible=false;if(!trailOnly){scene.add(this.trails);scene.userData.shipTrails=this.trails;}
  this.trailRight=new T.Vector3();this.trailOrigin=new T.Vector3();this.trailTangent=new T.Vector3();this.trailEye=new T.Vector3();this.trailTint=new T.Color();
  this.trailTints=new T.Float32BufferAttribute(new Float32Array(this.alphas.length*3).fill(1),3).setUsage(T.DynamicDrawUsage);
  this.geometry.setAttribute('stopTint',this.trailTints);
  const ribbonGeometry=new T.BufferGeometry(),indices=[];
  this.ribbonPositions=new T.Float32BufferAttribute(new Float32Array(this.alphas.length*6),3).setUsage(T.DynamicDrawUsage);
  this.ribbonAlphas=new T.Float32BufferAttribute(new Float32Array(this.alphas.length*2),1).setUsage(T.DynamicDrawUsage);
  ribbonGeometry.setAttribute('position',this.ribbonPositions);
  ribbonGeometry.setAttribute('alpha',this.ribbonAlphas);
  this.ribbonTints=new T.Float32BufferAttribute(new Float32Array(this.alphas.length*6).fill(1),3).setUsage(T.DynamicDrawUsage);
  ribbonGeometry.setAttribute('stopTint',this.ribbonTints);
  for(let i=0;i<this.alphas.length*2;i+=4)indices.push(i,i+1,i+2,i+1,i+3,i+2);
  ribbonGeometry.setIndex(indices);
  ribbonGeometry.setDrawRange(0,0);
  const material=this.material.clone();
  material.uniforms=this.material.uniforms;
  material.side=T.DoubleSide;
  this.ribbon=new T.Mesh(ribbonGeometry,material);
  this.ribbon.frustumCulled=false;
  this.trails.add(this.ribbon);
 }
 setTrailColor(color){
  const custom=typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color);
  const value=this.material.uniforms.trailColor.value;
  const gradient=paintGradient(color);
  this.trailGradient=gradient&&gradientSampler(gradient);
  if(gradient)value.setRGB(1,1,1);else if(custom)value.set(color).convertLinearToSRGB();else value.setRGB(.92,.97,1);
  this.material.userData.trailGradient=gradient;
  this.material.userData.trailColor=custom||gradient?paintColor(color):null;
 }
 makeGlows(points,normals){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,uniforms:{...this.uniforms,glowSize:{value:14}},vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform vec3 entryFlow;uniform float entryHeat;uniform float glowSize;varying float heat;void main(){vec3 n=normalize(mat3(modelMatrix)*normal);heat=pow(max(0.,dot(n,normalize(entryFlow))),1.8)*entryHeat;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=glowSize*heat;\n#include <logdepthbuf_vertex>\n}',fragmentShader:'#include <logdepthbuf_pars_fragment>\nvarying float heat;void main(){\n#include <logdepthbuf_fragment>\nfloat d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.)*heat;gl_FragColor=vec4(mix(vec3(1.,.15,.015),vec3(1.,.7,.2),pow(max(0.,1.-d),4.)),a*.7);}'});this.glows=new T.Points(g,mat);this.glows.name='Airflow surface plasma glow';this.glows.frustumCulled=false;this.rig.ship.add(this.glows);this.rig.ship.userData.entryGlows=this.glows;}
 bind(){let totalTriangles=0;const points=[],normals=[];const root=this.rig.model;root.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(root.matrixWorld).invert(),point=new T.Vector3(),matrix=new T.Matrix4(),extremes=[Infinity,-Infinity],sums=[new T.Vector3(),new T.Vector3()],counts=[0,0];root.traverse(mesh=>{if(!mesh.isMesh)return;matrix.multiplyMatrices(inverse,mesh.matrixWorld);const a=mesh.geometry?.attributes.position;if(a)totalTriangles+=Math.floor((mesh.geometry.index?.count||a.count)/3);if(a)for(let i=0;i<a.count;i++){point.fromBufferAttribute(a,i).applyMatrix4(matrix);for(let side=0;side<2;side++){const better=side===0?point.x<extremes[side]-.001:point.x>extremes[side]+.001;if(better){extremes[side]=point.x;sums[side].copy(point);counts[side]=1}else if(Math.abs(point.x-extremes[side])<.001){sums[side].add(point);counts[side]++}}}for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){if(!material?.isMeshStandardMaterial||material.userData.entryPlasma)return;material.userData.entryPlasma=true;material.userData.entryUniforms=this.uniforms;const before=material.onBeforeCompile,key=material.customProgramCacheKey();material.onBeforeCompile=(shader,renderer)=>{before.call(material,shader,renderer);plasmaShader(shader,this.uniforms)};material.customProgramCacheKey=()=>key+'-airflow-plasma';material.needsUpdate=true}});for(let i=0;i<2;i++)if(counts[i])this.tips[i].copy(sums[i]).divideScalar(counts[i]);const candidates=[];let triangleIndex=0;const stride=Math.max(1,Math.floor(totalTriangles/64));root.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry?.attributes.position)return;matrix.multiplyMatrices(inverse,mesh.matrixWorld);const p=mesh.geometry.attributes.position,idx=mesh.geometry.index?.array,n=idx?.length||p.count;for(let i=0;i+2<n;i+=3){if(triangleIndex++%stride!==0||candidates.length>=64)continue;const a=new T.Vector3().fromBufferAttribute(p,idx?idx[i]:i).applyMatrix4(matrix),b=new T.Vector3().fromBufferAttribute(p,idx?idx[i+1]:i+1).applyMatrix4(matrix),c=new T.Vector3().fromBufferAttribute(p,idx?idx[i+2]:i+2).applyMatrix4(matrix),normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();candidates.push({point:a.add(b).add(c).multiplyScalar(1/3).addScaledVector(normal,.035),normal})}});for(let i=0;i<64;i++){const index=parseInt(i.toString(2).padStart(6,'0').split('').reverse().join(''),2),c=candidates[index];if(!c)continue;points.push(...c.point.toArray());normals.push(...c.normal.toArray())}this.makeGlows(points,normals);this.makePlasma(points,normals);this.plume.fit();}

 makePlasma(points,normals){
  const shells=[];this.rig.model.traverse(mesh=>{if(mesh.isMesh&&!mesh.material?.transparent)shells.push(mesh)});
  const shellMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,uniforms:this.uniforms,
   vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
uniform float entryHeat;uniform float entryTime;uniform float plasmaDetail;varying vec3 normalWorld;varying vec3 heatPoint;void main(){normalWorld=normalize(mat3(modelMatrix)*normal);heatPoint=position;vec3 expanded=position+normal*(.08+(.18+.025*sin(dot(position,vec3(7.,3.,9.))-entryTime*18.))*entryHeat*plasmaDetail);gl_Position=projectionMatrix*modelViewMatrix*vec4(expanded,1.);
#include <logdepthbuf_vertex>
}`,
   fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform vec3 entryFlow;uniform float entryHeat;uniform float entryTime;uniform float plasmaDetail;varying vec3 normalWorld;varying vec3 heatPoint;void main(){
#include <logdepthbuf_fragment>
float facing=max(0.,dot(normalize(normalWorld),normalize(entryFlow)));float wave=sin(dot(heatPoint,vec3(11.,7.,13.))-entryTime*22.);float filaments=pow(.5+.5*sin(dot(heatPoint,vec3(19.,31.,7.))+wave*2.-entryTime*33.),3.);float hot=pow(facing,3.)*(.5+.5*filaments);float alpha=entryHeat*pow(facing,.7)*(.15+.28*filaments)*min(1.35,plasmaDetail);vec3 color=mix(vec3(1.,.035,.002),vec3(1.,.48,.055),filaments);color=mix(color,vec3(1.,.88,.48),hot*.65);gl_FragColor=vec4(color,alpha);}`});
  for(const mesh of shells){const shell=new T.Mesh(mesh.geometry,shellMaterial);shell.name='Thin airflow heat shield';shell.visible=false;mesh.add(shell);this.shells.push(shell);const outer=new T.Mesh(mesh.geometry,shellMaterial.clone());outer.material.uniforms={...this.uniforms,plasmaDetail:{value:2.8}};outer.name='Compressed bow shock';outer.visible=false;mesh.add(outer);this.outerShells.push(outer)}
  const g=new T.BufferGeometry(),p=[],n=[],ph=[];for(let i=0;i<points.length/3;i++)for(let end=0;end<2;end++){p.push(...points.slice(i*3,i*3+3));n.push(...normals.slice(i*3,i*3+3));ph.push(i*.61803398875,end)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('phase',new T.Float32BufferAttribute(ph,2));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,uniforms:{...this.uniforms,localFlow:{value:new T.Vector3()}},vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
uniform float entryTime;uniform float entryHeat;uniform vec3 entryFlow;uniform vec3 localFlow;attribute vec2 phase;varying float strength;varying float tail;void main(){tail=phase.y;float age=fract(phase.x+entryTime*(.8+fract(phase.x)*.7));float facing=max(0.,dot(normalize(mat3(modelMatrix)*normal),normalize(entryFlow)));strength=entryHeat*facing*(1.-age)*(phase.y>.5?.1:1.);vec3 lateral=normalize(cross(localFlow,vec3(.3,1.,.2))+vec3(.0001));float flutter=sin(entryTime*9.+phase.x*30.+age*14.);vec3 p=position+normal*(.12+age*.6)-localFlow*(age*12.+phase.y*(.6+entryHeat*2.8))+lateral*flutter*age*.4;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
varying float strength;varying float tail;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(mix(vec3(1.,.7,.2),vec3(1.,.065,.004),tail),strength*.9);}`});this.streaks=new T.LineSegments(g,material);this.streaks.name='Advected plasma sparks and fiery streaks';this.streaks.frustumCulled=false;this.streakRotation=new T.Quaternion();this.rig.ship.add(this.streaks);
 }

 update(dt,time,{flight,surface,crew,camera,quality='Medium',mobile=false,enabled=true,paused=false,warping=false}){const active=surface.active&&!crew.onFoot&&surface.launched,height=atmosphereAltitude(surface),vertical=surface.body?.solid===false?surface.pos.dot(surface.vel)/Math.max(.01,surface.pos.length()):surface.vel.y;
 let air=active?entryEffects(surface.body,height,surface.vel.length(),vertical):{plasma:0,wind:0,shake:0};
 this.groundDown.set(0,-1,0);
 if(!surface.active&&!warping&&!crew.onFoot){let body=null,best=Infinity;for(const candidate of flight.active||[]){if(!candidate.solid||!hasAtmosphere(candidate))continue;const distance=flight.pos.distanceToSquared(candidate.pos)/(candidate.r*candidate.r);if(distance<best){best=distance;body=candidate}}if(body){const h=(flight.pos.distanceTo(body.pos)/body.r-1)*120000;this.groundDown.copy(body.pos).sub(flight.pos).normalize();const radial=-flight.vel.dot(this.groundDown)*100000;air=entryEffects(body,h,flight.vel.length()*100000,radial)}}
 const exitFade=air.exit?T.MathUtils.smoothstep(height,1800,2000)*(1-T.MathUtils.smoothstep(height,4500,5000)):1;const heatTarget=paused||warping||crew.onFoot?0:air.plasma*exitFade;

 this.heat+=(heatTarget-this.heat)*(1-Math.exp(-dt*(heatTarget>this.heat?3:2)));
 if(surface.active&&(!active||height<=800||!hasAtmosphere(surface.body)))this.heat=0;

 this.plume.update(air.exit?this.heat:(1-T.MathUtils.smoothstep(height,3400,3600))*this.heat,time,this.groundDown,quality,mobile,camera);
 this.plume.shine.visible=!air.exit;
 this.uniforms.entryHeat.value=this.heat;this.uniforms.plasmaDetail.value=.8+graphicsPolicy(quality).planetDetail*.25;if(this.glows){this.glows.visible=this.heat>.002;this.glows.geometry.setDrawRange(0,Math.min(this.glows.geometry.attributes.position.count,mobile?16:quality==='Low'?12:quality==='Medium'?24:quality==='High'?40:64));this.glows.material.uniforms.glowSize.value=mobile?Math.min(16,8+graphicsPolicy(quality).planetDetail*2):10+graphicsPolicy(quality).planetDetail*7;}this.uniforms.entryTime.value=time;if(active&&surface.vel.lengthSq()>.01)this.uniforms.entryFlow.value.copy(surface.vel).normalize();// Offset in camera-local axes after every camera mode has placed its base view.
 this.shake+=((paused?0:air.shake)-this.shake)*(1-Math.exp(-dt*7));
 if(!paused&&!camera.userData.cinematic&&!camera.userData.cockpit&&this.shake>.0001){const amount=this.shake*(mobile?.085:.14);this.shakeOffset.set(Math.sin(time*17)+.32*Math.sin(time*29),.7*Math.sin(time*19+1.7),.2*Math.sin(time*13)).multiplyScalar(amount).applyQuaternion(camera.quaternion);camera.position.add(this.shakeOffset);camera.updateMatrixWorld()}
 if(this.streaks){this.streaks.visible=this.heat>.002;this.streaks.geometry.setDrawRange(0,Math.min(this.streaks.geometry.attributes.position.count,(mobile?Math.min(16,graphicsPolicy(quality).trailSamples):graphicsPolicy(quality).trailSamples)*2));this.rig.ship.getWorldQuaternion(this.streakRotation);this.localFlow.copy(this.uniforms.entryFlow.value).applyQuaternion(this.streakRotation.invert());this.streaks.material.uniforms.localFlow.value.copy(this.localFlow);}
 for(const shell of this.shells)shell.visible=this.heat>.002&&['High','Ultra','Ultra+'].includes(quality);for(const shell of this.outerShells)shell.visible=this.heat>.002&&!camera.userData.cockpit&&!mobile&&['Ultra','Ultra+'].includes(quality);

 const inBody=surface.active,velocity=inBody?surface.vel:flight.vel,speed=velocity.length();
 const near=!inBody&&flight.nearest?.(),gap=near&&hasAtmosphere(near)?flight.pos.distanceTo(near.pos)-near.r:Infinity;
 const approach=Number.isFinite(gap)?T.MathUtils.smoothstep(gap,0,35):1;
 const eligible=enabled&&!warping&&!crew.onFoot&&(!inBody||surface.launched);
 const target=T.MathUtils.smoothstep(speed,inBody?5:.05,inBody?25:1)*approach;
 this.updateTrails(dt,time,{trailScene:inBody?this.rig.ship.parent:this.scene,origin:inBody?null:flight.pos,camera,quality,mobile,eligible,target,paused,boost:flight.boostWindow});
 return air;
 }
 updateTrails(dt,time,{trailScene=this.rig.ship.parent,origin,camera,quality,mobile,eligible,target=1,paused=false,boost=false}){
 if(trailScene&&this.trails.parent!==trailScene){trailScene.add(this.trails);this.samples.length=0;}
 this.opacity+=((eligible&&!paused?target:0)-this.opacity)*(1-Math.exp(-dt*6));
 this.material.uniforms.strength.value=this.opacity*(boost?1:.48);
 if(!paused)this.material.uniforms.trailTime.value=time;
 this.trails.visible=eligible&&this.opacity>.005;
 if(!this.trails.visible){
  this.samples.length=0;this.geometry.setDrawRange(0,0);this.ribbon.geometry.setDrawRange(0,0);return;
 }
 const inBody=!origin;
 origin??=this.trailOrigin.set(0,0,0);
 const anchors=this.tips.map(tip=>this.rig.shipTrailTips?this.rig.model.localToWorld(tip.clone()):this.rig.ship.localToWorld(tip.clone()));
 const policy=graphicsPolicy(quality),count=mobile?Math.min(20,policy.trailSamples):policy.trailSamples;
 this.sampleTime=(this.sampleTime||0)+dt;
 if(!paused&&(this.sampleTime>=1/60||!this.samples.length)){
  this.sampleTime=0;this.samples.unshift(anchors.map(tip=>tip.clone().add(origin)));if(this.samples.length>count)this.samples.length=count;
 }
 const length=inBody?24:boost?150:65;let n=0;
 // Clip each continuous polyline once at its distance budget; never fold old samples onto a sphere.
 for(let side=0;side<2;side++){const previous=anchors[side].clone();let travelled=0;
 for(let i=0;i<this.samples.length;i++){const point=this.point.copy(this.samples[i][side]).sub(origin),segment=point.distanceTo(previous);if(segment<.0001)continue;const remaining=length-travelled,clipped=segment>remaining;if(clipped)point.lerpVectors(previous,point,remaining/segment);const endDistance=travelled+Math.min(segment,remaining);previous.toArray(this.positions,n*3);this.alphas[n++]=Math.pow(Math.max(0,1-travelled/length),1.6);point.toArray(this.positions,n*3);this.alphas[n++]=Math.pow(Math.max(0,1-endDistance/length),1.6);previous.copy(point);travelled=endDistance;if(clipped||travelled>=length||n>=this.alphas.length-2)break;}}

 for(let i=0;i<n;i++){
  const age=1-this.alphas[i]**.625,offset=i*3;
  const width=.085*this.alphas[i];
  const tint=this.trailTint;
  if(this.trailGradient)this.trailGradient(age,tint).convertLinearToSRGB();
  else tint.setRGB(1,1,1);
  this.trailTints.setXYZ(i,tint.r,tint.g,tint.b);
  this.ribbonTints.setXYZ(i*2,tint.r,tint.g,tint.b);
  this.ribbonTints.setXYZ(i*2+1,tint.r,tint.g,tint.b);
  this.point.fromArray(this.positions,offset);
  this.trailTangent.fromArray(this.positions,(i^1)*3).sub(this.point).multiplyScalar(i%2?-1:1);
  if(camera){
   this.trailEye.copy(camera.position).sub(this.point);
   this.trailRight.crossVectors(this.trailTangent,this.trailEye).normalize();
  }
  if(!camera||this.trailRight.lengthSq()<.001)this.trailRight.set(1,0,0).applyQuaternion(this.rig.ship.quaternion);
  this.point.addScaledVector(this.trailRight,-width);
  this.ribbonPositions.setXYZ(i*2,this.point.x,this.point.y,this.point.z);
  this.point.addScaledVector(this.trailRight,width*2);
  this.ribbonPositions.setXYZ(i*2+1,this.point.x,this.point.y,this.point.z);
  this.ribbonAlphas.setX(i*2,this.alphas[i]*.65);
  this.ribbonAlphas.setX(i*2+1,this.alphas[i]*.65);
 }
 this.ribbon.geometry.setDrawRange(0,n*3);
 this.ribbonPositions.needsUpdate=true;this.ribbonAlphas.needsUpdate=true;this.trailTints.needsUpdate=true;this.ribbonTints.needsUpdate=true;
 this.geometry.setDrawRange(0,n);this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.alpha.needsUpdate=true;
 }
 disposeTrails(){this.trails.removeFromParent();this.geometry.dispose();this.material.dispose();this.ribbon.geometry.dispose();this.ribbon.material.dispose();}

}
export function ensureTrailsControl(doc){let input=doc.getElementById('shipTrails');if(input)return input;const label=doc.createElement('label');label.append(doc.createTextNode('Ship Trails in Space'));input=doc.createElement('input');input.id='shipTrails';input.type='checkbox';input.checked=true;label.append(input);(doc.getElementById('installGame')?.closest('.settingsSection')||doc.querySelector('#settingsContent .settingsSection')||doc.getElementById('settingsContent')).append(label);return input}
