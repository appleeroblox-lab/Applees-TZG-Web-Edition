import {FlightLandscape} from './flight-landscape.js';
import {atmosphereProfile} from './atmosphere-profiles.js?v=119';
import * as T from './vendor/three.module.js';
import {hasAtmosphere,hasGlobeMode,globeHeight,globeExitHeight,PLANET_VIEW_RADIUS} from './atmospheric-flight.js?v=168';
import {surfaceFrame} from './surface-frame.js';
// Geometry is swapped only after a complete black frame, never dissolved in view.
export class TerrainViewSwitch{
 constructor(){this.mode='ground';this.target='ground';this.phase='idle';this.elapsed=0;this.opacity=0}
 update(dt,target){if(this.phase==='idle'&&target!==this.mode){this.target=target;this.phase='out';this.elapsed=0}if(this.phase==='out'){this.elapsed+=dt;this.opacity=Math.min(1,this.elapsed/.25);if(this.opacity===1)this.phase='covered'}else if(this.phase==='covered'){this.mode=this.target;this.phase='in';this.elapsed=0;this.opacity=1}else if(this.phase==='in'){this.elapsed+=dt;this.opacity=Math.max(0,1-this.elapsed/.35);if(this.opacity===0)this.phase='idle'}return this.mode}
}
export class PlanetTransition{
 constructor(view){this.view=view;this.terrain={value:1};this.opacity={value:0};this.body=null;this.globe=null;this.limb=null;this.horizon=null;this.materials=[];this.frame=new T.Quaternion();this.cover=new TerrainViewSwitch();this.hidden=new Map();this.onFade=null;this.globeMap=null;this.textureReady=false;this.generation=0;this.travel=new T.Quaternion();this.lastPosition=new T.Vector3();this.baseRotation=new T.Quaternion();this.moveAxis=new T.Vector3();this.motionStep=new T.Quaternion();this.sunDirection=new T.Vector3(0,1,0);}
 restore(){for(const [object,visible]of this.hidden)object.visible=visible;this.hidden.clear()}
 reset(){this.landscape?.dispose();this.landscape=null;this.generation++;this.texturePending=false;this.globeMap?.dispose();this.globeMap=null;this.textureReady=false;this.restore();if(this.globe){this.view.scene.remove(this.globe);this.globe.traverse(o=>{if(o.userData.ownedGeometry)o.geometry?.dispose()});for(const m of this.materials)m.dispose()}this.globe=null;this.limb=null;this.horizon=null;this.materials=[];this.body=null;this.travel.identity();this.cover=new TerrainViewSwitch();this.terrain.value=1;this.opacity.value=0;this.onFade?.(0)}
 build(body){this.reset();this.body=body;if(this.view.session.altitude>=globeHeight(body)){this.cover.mode=this.cover.target='orbit'}if(!hasGlobeMode(body)||!body.mesh)return;this.globe=new T.Group();this.globe.name='Close planet horizon view';const source=body.mesh.material,ground=new T.MeshStandardMaterial({map:source?.map||null,color:source?.color||body.color||'#468bd1',roughness:1,fog:false});if(body.volcanic){ground.onBeforeCompile=source.onBeforeCompile;ground.customProgramCacheKey=source.customProgramCacheKey;}const lite=this.view.mobile||this.view.quality==='Low';
 const simple=lite&&body.mesh.geometry?.type==='SphereGeometry'&&body.mesh.geometry.attributes.position.count>2000;
 this.surface=new T.Mesh(simple?new T.SphereGeometry(body.r,48,28):body.mesh.geometry,ground);
 if(simple)this.surface.userData.ownedGeometry=true;
 this.globe.add(this.surface);this.materials.push(ground);this.cloudOffset={value:0};this.cloudMap={value:!hasAtmosphere(body)||body.name==='Earth'?null:body.clouds?.material.map||null};if(this.cloudMap.value){ground.onBeforeCompile=shader=>{Object.assign(shader.uniforms,{globeCloudMap:this.cloudMap,globeCloudOffset:this.cloudOffset});shader.fragmentShader='uniform sampler2D globeCloudMap;uniform float globeCloudOffset;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\nfloat cloudMask=pow(texture2D(globeCloudMap,fract(vMapUv+vec2(globeCloudOffset,0.))).a,1.8)*.35;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),cloudMask);\n#endif')};ground.customProgramCacheKey=()=>'opaque-globe-cloud-map';}
 this.baseRotation.copy(body.mesh.quaternion);this.lastPosition.copy(this.view.session.pos);const palette=atmosphereProfile(body);
 if(palette){const limbMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,toneMapped:false,uniforms:{rimFade:{value:1},sunDirection:{value:new T.Vector3(0,1,0)},limbTint:{value:new T.Color(palette.rim)},horizonTint:{value:new T.Color(palette.air[1])},planetCenter:{value:new T.Vector3()},planetRadius:{value:PLANET_VIEW_RADIUS}},vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 worldNormal;varying vec3 worldPoint;void main(){worldNormal=normalize(mat3(modelMatrix)*normal);worldPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform float rimFade;uniform vec3 sunDirection;uniform vec3 limbTint;uniform vec3 horizonTint;uniform vec3 planetCenter;uniform float planetRadius;varying vec3 worldNormal;varying vec3 worldPoint;void main(){
#include <logdepthbuf_fragment>
vec3 ray=normalize(worldPoint-cameraPosition);vec3 center=planetCenter-cameraPosition;float along=dot(center,ray);if(along>0.&&dot(center,center)-along*along<planetRadius*planetRadius)discard;vec3 tangent=cameraPosition+ray*max(0.,along)-planetCenter;float height=max(0.,length(tangent)-planetRadius);vec3 n=normalize(tangent);float rim=exp(-height/(planetRadius*.0045));float day=smoothstep(-.2,.35,dot(n,normalize(sunDirection)));vec3 color=mix(limbTint,horizonTint,pow(rim,5.)*.24);float glow=rim*(.14+1.25*day);gl_FragColor=vec4(color*(1.3+1.8*rim),glow*rimFade);

#include <colorspace_fragment>
}`});this.limb=new T.Mesh(new T.SphereGeometry(body.r*1.025,lite?40:64,lite?24:40),limbMaterial);this.limb.name='Body-colored silhouette atmosphere';this.limb.userData.ownedGeometry=true;this.globe.add(this.limb);this.materials.push(limbMaterial);}this.globe.scale.setScalar(PLANET_VIEW_RADIUS/body.r);this.globe.visible=false;this.view.scene.add(this.globe);const texture=body.texture;if(texture&&globalThis.document?.createElementNS){const generation=this.generation;this.texturePending=true;const pending=new T.TextureLoader().load('./textures/'+texture,map=>{if(this.generation!==generation){map.dispose();return}map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;this.globeMap=map;this.texturePending=false;this.textureReady=true;this.surface.material.map=map;this.surface.material.color.set(0xffffff);this.surface.material.needsUpdate=true},undefined,()=>{if(this.generation===generation)this.texturePending=false});if(!this.textureReady)this.globeMap=pending}}
 hideGround(rig){
  const v=this.view,stream=v.session.stream;
  // Discard retired streamed chunks rather than retaining them until landing.
  if(this.streamRevision!==stream?.collisionRevision){
   this.streamRevision=stream?.collisionRevision;
   for(const o of this.hidden.keys())if(!o.parent)this.hidden.delete(o);
  }
  const hide=o=>{
   if(!this.hidden.has(o))this.hidden.set(o,o.visible);
   o.visible=false;
  };
  // Keep the original weather systems active. Earth owns its instanced
  // clouds under the drift root. Other worlds use the minerals cloud pool.
  for(const root of v.scene.children){
   if(root.userData.shipTrail||root.userData.mode==='ship'||root.userData.mode==='foot'||
    root===v.scene.userData.shipTrails||root===this.landscape?.group||root===this.globe||
    root===rig.ship||root===v.celestial?.group||root===v.aurora?.group||root.isLight||root===v.skyDome)continue;
   if(root===v.minerals){
    for(const child of root.children)if(child!==v.skyDome&&!child.material?.userData?.terrainCloud)hide(child);
   }else if(root===stream?.group&&stream.drift?.clouds){
    for(const child of root.children){
     if(child!==stream.drift.root)hide(child);
     else for(const item of child.children)if(!item.userData.clouds)hide(item);
    }
   }else hide(root);
  }
 }
 update(rig,dt=1/60,camera=null){const v=this.view,s=v.session;if(this.body!==s.body)this.build(s.body);if(!this.globe)return;
 const h=s.altitude,before=this.cover.mode;
 const start=globeHeight(s.body),orbit=h>=start;
 this.cover.mode=this.cover.target=orbit?'orbit':'ground';
 if(!this.landscape&&h>45&&h<start+650&&globalThis.document?.createElementNS&&s.drift)
  this.landscape=new FlightLandscape(v,s.body);
 const distant=this.landscape?.update(h,dt);
 if(!orbit&&!distant&&this.hidden.size)this.restore();
 if(!orbit&&distant)this.hideGround(rig);
 // While the curved terrain fully covers the planet, skip the duplicate disk.
 const opacity=distant?this.landscape.land.material.uniforms.blend.value:0;
 this.surface.visible=opacity<1;
 if(this.limb){
  this.limb.visible=opacity<1;
  this.limb.material.uniforms.rimFade.value=1-opacity;
 }
 this.globe.visible=orbit;this.terrain.value=orbit?0:1;this.opacity.value=orbit?1:0;if(orbit&&before!==this.cover.mode){this.baseRotation.copy(s.body.mesh.quaternion);this.lastPosition.copy(s.pos)}if(orbit&&dt>0){this.cloudOffset.value=(this.cloudOffset.value+dt*.0012)%1;const dx=s.pos.x-this.lastPosition.x,dz=s.pos.z-this.lastPosition.z,distance=Math.hypot(dx,dz);if(distance>0&&distance<2000){this.moveAxis.set(-dz,0,dx).normalize();this.motionStep.setFromAxisAngle(this.moveAxis,distance/PLANET_VIEW_RADIUS);this.travel.premultiply(this.motionStep).normalize()}}this.lastPosition.copy(s.pos);this.frame.setFromRotationMatrix(surfaceFrame(s.body,s.normal,v.celestial?.bodies||s.flight.bodies));this.globe.quaternion.copy(this.travel).multiply(this.frame).multiply(this.baseRotation);
 // Keep the travel frame and simulation scale fixed. Pull the visual globe
 // back only after the local terrain crossfade has ended.
 const zoom=T.MathUtils.smoothstep(h,start+500,globeExitHeight(s.body)-220);
 const half=(camera?.fov||60)*Math.PI/360;
 const fit=Math.atan(Math.tan(half)*Math.min(1,camera?.aspect||1));
 const radius=this.displayRadius=PLANET_VIEW_RADIUS/(1+zoom*39);
 const gap=T.MathUtils.lerp(h+12,radius/Math.sin(fit*.81)-radius,zoom);
 this.globe.scale.setScalar(radius/s.body.r);
 this.globe.position.set(s.pos.x,s.pos.y-gap-radius,s.pos.z);
 if(this.limb){
  this.limb.material.uniforms.planetRadius.value=radius;
  this.limb.material.uniforms.planetCenter.value.copy(this.globe.position);
 }
 if(!orbit)return;this.hideGround(rig);const source=s.body.mesh.material,map=this.textureReady?this.globeMap:source?.map;if(this.surface.material.map!==map){this.surface.material.map=map||null;this.surface.material.needsUpdate=true}if(this.textureReady)this.surface.material.color.set(0xffffff);else this.surface.material.color.copy(source?.color||new T.Color(s.body.color||'#468bd1'));this.sunDirection.copy(s.orbitLight?.sun||s.earthEnvironment?.sun||v.sun?.position||new T.Vector3(0,1,0)).normalize();this.limb?.material.uniforms.sunDirection.value.copy(this.sunDirection);if(v.skyDome)v.skyDome.renderOrder=-10}
}
