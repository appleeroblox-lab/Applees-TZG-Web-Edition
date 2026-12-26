import * as T from './vendor/three.module.js';
import {PLANET_VIEW_RADIUS,globeHeight} from './atmospheric-flight.js?v=168';
import {atmosphereProfile} from './atmosphere-profiles.js?v=119';
import {surfacePalette} from './surface-palette.js';
import {height,SEA,profile} from './drift/land.js';

// A fixed world-space shoreline survives the coarse outer mesh even when the
// launch site is far behind the camera. Only wet worlds need the local mask.
function shoreline(p){
 const n=p.wet?128:1, extent=p.oceanWorld?256:1152;
 const left=p.oceanWorld?-144:-192,top=p.oceanWorld?-138:-576;
 const data=new Uint8Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=left+(i+.5)*extent/n,z=top+(j+.5)*extent/n;
  const delta=height(x,z,p)-SEA;
  data[j*n+i]=T.MathUtils.clamp(Math.floor(128+delta*(p.oceanWorld?96:16)),0,255);
 }
 const map=new T.DataTexture(data,n,n,T.RedFormat);
 map.magFilter=map.minFilter=T.LinearFilter;
 map.needsUpdate=true;
 return {map,region:new T.Vector3(left,top,extent)};
}

function rings(steps,sides){
 const vertices=[0,0,0],indices=[];
 for(let j=1;j<=steps;j++){
  const r=35000*(j/steps)**3;
  for(let i=0;i<sides;i++){
   const a=i*2*Math.PI/sides;
   vertices.push(r*Math.cos(a),0,r*Math.sin(a));
   const k=1+(j-1)*sides+i,l=k-i+(i+1)%sides;
   if(j===1)indices.push(0,l,k);
   else indices.push(k-sides,l-sides,k,l-sides,l,k);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('tint',new T.BufferAttribute(new Float32Array(vertices.length),3));
 geo.setIndex(indices);
 return geo;
}

const vertex=`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 tint;
uniform float radius,altitude,air;
uniform vec2 center;
varying vec3 localPoint,groundColor;
varying float mist;
void main(){
 vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 float d=distance(p.xz,center);
 localPoint=p;
 groundColor=tint;
 p.y-=d*d/(radius+sqrt(max(1.,radius*radius-d*d)));
 float path=d*(.000108-.000080*smoothstep(0.,3000.,altitude));
 float haze=1.-exp(-path-altitude*.000020);
 haze=mix(smoothstep(11000.,31000.,d),haze,air);
 mist=mix(haze,1.,smoothstep(7900.,17700.,d));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #include <logdepthbuf_vertex>
}`;
const fragment=`
#include <logdepthbuf_pars_fragment>
uniform sampler2D shore,detail;
uniform vec3 tile;
uniform float detailBlend;
uniform vec3 region,fogTint,water,sand;
uniform float wet,ocean,day,blend;
varying vec3 localPoint,groundColor;
varying float mist;
void main(){
 #include <logdepthbuf_fragment>
 #ifdef LITE
 vec3 c=groundColor*.94;
 #else
 vec3 normal=normalize(cross(dFdx(localPoint),dFdy(localPoint)));
 float light=.41+.69*max(0.,dot(normal,vec3(-.51,.79,.34)));
 vec3 c=groundColor*mix(.94,light,.36);
 #endif
 if(detailBlend>0.){
  vec2 q=(localPoint.xz-tile.xy)/tile.z;
  float weight=1.-smoothstep(.34,.5,length(q));
  c=mix(c,texture2D(detail,q+.5).rgb,weight*detailBlend);
 }
 if(wet>.5){
  vec2 uv=(localPoint.xz-region.xy)/region.z;
  float level=texture2D(shore,uv).r;
  vec2 edge=min(uv,1.-uv);
  if(ocean>.5){
   level=mix(level,0.,smoothstep(.32,.49,length(uv-.5)));
  }else level=mix(1.,level,smoothstep(0.,.035,min(edge.x,edge.y)));
  float beach=1.-smoothstep(.52,.71,level);
  vec3 sea=water*(.72+.52*smoothstep(.05,.52,level));
  if(ocean>.5){
   float shelf=1.-smoothstep(60.,260.,length((localPoint.xz+vec2(16.,10.))*vec2(.85,1.16)));
   sea=mix(sea,vec3(.025,.34,.39),shelf*.56);
  }
  c=mix(sea,mix(c,sand,beach),smoothstep(.48,.52,level));
 }
 gl_FragColor=vec4(mix(c*day,fogTint,mist),blend);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export class FlightLandscape{
 constructor(view,body){
  this.view=view;
  const p=this.p=view.session.drift||profile(body);
  const palette=surfacePalette(body),env=atmosphereProfile(body);
  const mobile=view.mobile||view.quality==='Low';
  this.ground=new T.Color(p.oceanWorld?'#799675':p.earth?'#688253':palette.ground);
  this.rock=new T.Color(p.earth?'#89857c':palette.accent);
  const {map,region}=shoreline(p);
  const values={shore:map,region,detail:map,detailBlend:0,tile:new T.Vector3(0,0,12288),center:new T.Vector2(),radius:PLANET_VIEW_RADIUS,
   wet:+p.wet,ocean:+p.oceanWorld,fogTint:new T.Color(),water:new T.Color(p.methane?'#45666a':'#125d82'),
   sand:new T.Color(p.methane?palette.ground:'#dbc28e'),altitude:0,day:1,air:env?1:0,blend:0};
  const uniforms=this.u=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
  const mat=new T.ShaderMaterial({uniforms,defines:mobile?{LITE:1}:{},vertexShader:vertex,fragmentShader:fragment,
   transparent:true,depthWrite:true,depthTest:true});
  this.group=new T.Group();
  this.group.name='Curved flight terrain';
  this.group.visible=false;
  this.land=new T.Mesh(rings(mobile?35:56,mobile?72:112),mat);
  // Draw ahead of all transparent ship meshes, including nested engine effects.
  this.group.renderOrder=this.land.renderOrder=-100;
  this.land.frustumCulled=false;
  this.land.userData.labelNonSolid=true;
  this.group.add(this.land);
  view.scene.add(this.group);
  this.start=globeHeight(body);
  this.extent=12288;
  this.pending=false;
  this.size=mobile?256:448;
  if(!p.oceanWorld&&typeof Worker!=='undefined'){
   try{
    this.worker=new Worker(new URL('./flight-colors.js?v=329.9',import.meta.url),{type:'module'});
    this.worker.onerror=()=>{this.worker?.terminate();this.worker=null};
    this.worker.onmessage=({data:{cx,cz,rgba}})=>{
     this.pending=false;
     // Drop a late tile after a long jump. The coarse mesh still follows the ship.
     const {x,z}=this.view.session.pos;
     if(Math.hypot(x-cx,z-cz)>this.extent*.45)return;
     const tex=new T.DataTexture(rgba,this.size,this.size);
     tex.magFilter=tex.minFilter=T.LinearFilter;
     tex.needsUpdate=true;
     if(this.u.detail.value!==map)this.u.detail.value.dispose();
     this.u.detail.value=tex;
     this.u.tile.value.set(cx,cz,this.extent);
    };
   }catch{this.worker=null}
  }
 }
 sample(cx,cz){
  const {position,tint}=this.land.geometry.attributes,p=this.p;
  const color=new T.Color();
  for(let i=0;i<position.count;i++){
   const x=cx+position.getX(i),z=cz+position.getZ(i);
   const y=height(x,z,p);
   position.setY(i,p.wet?Math.max(y,SEA):y);
   color.copy(this.ground);
   if(!p.oceanWorld)color.lerp(this.rock,T.MathUtils.smoothstep(y,8,25)*.36);
   tint.setXYZ(i,color.r,color.g,color.b);
  }
  position.needsUpdate=tint.needsUpdate=true;
  this.group.position.set(cx,0,cz);
  this.sampled=true;
 }
 update(h,dt,visible=true){
  const {session:s}=this.view,u=this.u,state=s.orbitLight||s.earthEnvironment;

  if(this.worker&&(visible||h>100&&h<this.start+500)){
   const {x,z}=s.pos,tile=u.tile.value;
   const distance=Math.max(Math.abs(x-tile.x),Math.abs(z-tile.y));
   if(!this.pending&&(u.detail.value===u.shore.value||distance>this.extent*.21)){
    this.pending=true;
    this.worker.postMessage({p:this.p,cx:Math.round(x/2048)*2048,cz:Math.round(z/2048)*2048,
      extent:this.extent,size:this.size,soil:this.ground.toArray(),rock:this.rock.toArray()});
   }
   if(u.detail.value!==u.shore.value)u.detailBlend.value=Math.min(1,u.detailBlend.value+Math.max(dt,1/60)*2);
  }
  this.group.visible=visible;
  if(!visible&&!this.sampled&&h>100&&h<320)this.sample(Math.round(s.pos.x/512)*512,Math.round(s.pos.z/512)*512);
  if(!visible)return false;
  const {x,z}=s.pos;
  const anchor=this.group.position;
  if(!this.sampled||Math.max(Math.abs(anchor.x-x),Math.abs(anchor.z-z))>320)
   this.sample(Math.round(x/512)*512,Math.round(z/512)*512);
  u.center.value.set(x,z);
  u.altitude.value=h;
  u.day.value=.045+.955*(state?.day??1);
  if(u.air.value&&this.view.scene.fog)u.fogTint.value.copy(this.view.scene.fog.color);
  else u.fogTint.value.set(0x080b11);
  u.blend.value=1;
  return true;
 }
 dispose(){
  this.group.removeFromParent();
  this.worker?.terminate();
  if(this.u.detail.value!==this.u.shore.value)this.u.detail.value.dispose();
  this.u.shore.value.dispose();
  this.land.geometry.dispose();
  this.land.material.dispose();
 }
}
