import * as T from './vendor/three.module.js';
import {PLANET_VIEW_RADIUS} from './atmospheric-flight.js?v=168';
import {atmosphereProfile} from './atmosphere-profiles.js?v=119';
import {surfacePalette} from './surface-palette.js';
import {profile} from './drift/land.js';

let field,retryAt=0;
// Shared scalar data, never a colour image. R elevation, G slope light, B condensed moisture.
function lookup(){
 if(!field||(field.userData.failed&&Date.now()>=retryAt)){
  field=new T.TextureLoader().load('./textures/flight-field.webp',t=>{t.userData.ready=true},undefined,()=>{field.userData.failed=true;retryAt=Date.now()+30000});
  field.wrapS=field.wrapT=T.RepeatWrapping;
  field.flipY=false;
 }
 return field;
}
function rings(steps,sides,extent){
 const vertices=[0,0,0],indices=[];
 for(let j=1;j<=steps;j++){
  const r=extent*(j/steps)**2.45;
  for(let i=0;i<sides;i++){
   const a=i*2*Math.PI/sides;
   vertices.push(r*Math.cos(a),0,r*Math.sin(a));
   const k=1+(j-1)*sides+i,l=k-i+(i+1)%sides;
   if(j===1)indices.push(0,l,k);
   else indices.push(k-sides,l-sides,k,l-sides,l,k);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
 return geo;
}
const common=`
uniform sampler2D field;
uniform vec3 fogTint,soil,rock,water,cloudTint;
uniform vec2 shift,wind;
uniform float altitude,radius,blend,day,wet,earth,air,cloudCover,level,ocean,cloudShift;
varying float mist;
varying vec3 ground;
varying vec2 uvLand;
`;
const vertex=`
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){
 vec3 p=position;
 float d=length(p.xz);
 uvLand=(p.xz+modelMatrix[3].xz)/16000.+shift;
 float drop=d*d/(radius+sqrt(max(1.,radius*radius-d*d)));
 p.y=level-drop;
 #ifdef CLOUD
 p.y+=(textureLod(field,uvLand*2.3-wind+level*.00041,2.).b-.5)*435.;
 #endif
 #ifndef CLOUD
 float height=(textureLod(field,uvLand,2.).r-.24)*1190.;
 float belt=smoothstep(200.,2450.,d)*(1.-smoothstep(9500.,17500.,d));
 p.y+=mix(max(-30.,height),max(0.,height),wet)*belt*(1.-ocean);
 #endif
 ground=(modelMatrix*vec4(p,1.)).xyz;
 #ifdef CLOUD
 mist=1.-exp(-length(ground-cameraPosition)*.000105);
 #else
 float path=d*(.000108-.000080*smoothstep(0.,3000.,altitude));
 float haze=1.-exp(-path-altitude*.000020);
 haze=mix(smoothstep(11000.,31000.,d),haze,air);
 haze=mix(haze,1.,smoothstep(7900.,17700.,d));
 mist=haze;
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(ground,1.);
 #include <logdepthbuf_vertex>
}`;
const land=`
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>

 vec3 f=texture2D(field,uvLand).rgb;
 vec3 grit=texture2D(field,uvLand*9.3).rgb;
 float h=mix(f.r,.12,ocean)+.012*(grit.b-.5);
 float slope=f.g*.66+grit.g*.34;
 vec3 plains=mix(soil,rock,smoothstep(.31,.57,h));
 plains=mix(plains,vec3(.75,.82,.87),earth*smoothstep(.66,.84,h+.12*slope+.09*(grit.b-.5)));
 vec3 c=plains*(.19+1.26*slope)*(.61+.76*grit.b);
 float coast=wet*(1.-smoothstep(.235,.245,h));
 vec3 sea=water*(.53+1.22*smoothstep(.10,.245,h))*(.93+.13*grit.g);
 c=mix(c,sea,coast);
 #ifndef MOBILE
 float shadow=smoothstep(.58,.8,texture2D(field,uvLand*2.3-wind+cloudShift).b);
 c*=day*(1.-.29*shadow*cloudCover);
 #else
 c*=day;
 #endif
 gl_FragColor=vec4(mix(c,fogTint,mist),blend);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const clouds=`
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>
 vec2 uv=uvLand*2.3-wind+level*.00041;
 float d=length(ground-cameraPosition);
 float p=texture2D(field,uv).b;
 float micro=texture2D(field,uv*5.6).b;
 float mass=p+.23*(micro-.5);
 float coverage=smoothstep(.60-.19*cloudCover,.84-.16*cloudCover,mass);
 float alpha=coverage*(1.-smoothstep(4300.,16000.,d))*smoothstep(0.,110.,d);
 #ifdef MOBILE
 float sunEdge=.52+.22*p;
 #else
 float sunEdge=texture2D(field,uv+vec2(.004,.002)).b;
 #endif
 float light=clamp(.92+(p-sunEdge)*2.6+.22*micro,.46,1.38);
 vec3 c=cloudTint*light*day*mix(.73,1.,smoothstep(-90.,90.,cameraPosition.y-ground.y));
 gl_FragColor=vec4(mix(c,fogTint,mist),alpha*blend*.96);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export class FlightLandscape{
 constructor(view,body){
  this.view=view;this.body=body;this.group=new T.Group();this.group.visible=false;
  this.group.name='Curved flight terrain';view.scene.add(this.group);
  const p=profile(body),env=atmosphereProfile(body),palette=surfacePalette(body);
  this.env=env;
  const seed=(p.seed>>>0)/4294967296;
  const mobile=view.mobile||view.quality==='Low';
  const values={field:lookup(),shift:p.earth?new T.Vector2(.5,.5):new T.Vector2(seed,seed*3.17),
   wind:new T.Vector2(),radius:PLANET_VIEW_RADIUS,earth:+p.earth,wet:+p.wet,ocean:+p.oceanWorld,
   fogTint:new T.Color(),soil:new T.Color(p.earth?'#658354':palette.ground),
   rock:new T.Color(p.earth?'#89857c':palette.accent),water:new T.Color(p.methane?'#45666a':'#125d82'),
   cloudTint:new T.Color(env?.cloud||'#ffffff'),altitude:0,day:1,air:env?1:0,cloudCover:0,cloudShift:Math.max(540,(env?.height||0)*4.9)*.00041+.018};
  const u=this.u=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
  function mesh(geo,level,cloud){
   const mat=new T.ShaderMaterial({uniforms:{...u,level:{value:level},blend:{value:0}},
    vertexShader:common+vertex,fragmentShader:common+(cloud?clouds:land),
    defines:{...(cloud?{CLOUD:1}:{}),...(mobile?{MOBILE:1}:{})},transparent:true,side:cloud?T.DoubleSide:T.FrontSide,depthWrite:!cloud});
   mat.forceSinglePass=true;
   const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=cloud?2:1;
   m.userData.labelNonSolid=true;return m;
  }
  this.land=mesh(rings(mobile?31:64,mobile?68:128,33000),0,false);
  this.group.add(this.land);
  if(env?.opacity>0&&!body.noClouds){
   this.cloud=mesh(rings(mobile?12:16,mobile?36:48,17500),Math.max(540,env.height*4.9),true);
   this.group.add(this.cloud);
  }
  this.age=0;
 }
 update(h,dt){
  const {session:s}=this.view,u=this.u,env=this.env,state=s.orbitLight||s.earthEnvironment;
  const smooth=T.MathUtils.smoothstep;
  if(!u.field.value.userData.ready){this.group.visible=false;if(Date.now()>=retryAt)u.field.value=lookup();return false}
  this.age=Math.min(1,this.age+Math.max(dt,1/60)*2);
  const alpha=smooth(h,85,320)*(1-smooth(h,3000,Math.min(s.exitHeight-80,3900)))*this.age;
  this.group.visible=alpha>0;
  if(!this.group.visible)return false;
  this.group.position.set(s.pos.x,Math.min(85,h*.25),s.pos.z);
  u.altitude.value=h;
  u.day.value=.045+.955*(state?.day??1);
  u.cloudCover.value=this.cloud?Math.min(1,(state?.cloud??.28)*.6+env.opacity):0;
  if(env&&this.view.scene.fog)u.fogTint.value.copy(this.view.scene.fog.color);
  else u.fogTint.value.set(0x080b11);
  this.land.material.uniforms.blend.value=alpha;
  if(this.cloud){
   const t=(this.view.cloudTime||0)*(env.wind||0)/7000;
   u.wind.value.set(t,t*.23);
   this.cloud.material.uniforms.blend.value=alpha*Math.min(1,env.opacity*2.8);
  }
  return h>=320&&this.age>=1;
 }
 dispose(){
  this.group.removeFromParent();
  for(const m of this.group.children){m.geometry.dispose();m.material.dispose()}
 }
}
