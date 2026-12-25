import * as T from './vendor/three.module.js';

// One periodic, mipmapped field shared by every disk. No per-frame texture uploads.
let turbulence;
function plasmaField(){
 if(turbulence)return turbulence;
 const pixels=new Uint8Array(256*256);
 let seed=41393;
 for(let i=0;i<pixels.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  pixels[i]=seed>>>24;
 }
 const map=new T.DataTexture(pixels,256,256,T.RedFormat);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;
 map.needsUpdate=true;
 return turbulence=map;
}

// Project the orbital plane in the actual camera basis, including camera roll.
// The proxy sits tangent to the near side of the shadow so plasma can cross it.
const vertexShader=`
#include <common>
#include <logdepthbuf_pars_vertex>
uniform vec3 axis;
uniform float radius;
varying vec2 impact;
varying float opening,phase,sideSign;
void main(){
 vec3 center=modelViewMatrix[3].xyz;
 float R=radius*length(modelViewMatrix[0].xyz);
 float D=max(length(center),.001);
 vec3 sight=-center/D;
 vec3 normal=normalize(mat3(viewMatrix)*axis);
 float cosine=dot(normal,sight);
 vec3 tangent=cross(normal,sight);
 vec3 anchor=normalize(mat3(viewMatrix)*normalize(cross(axis,vec3(0.,0.,1.))));
 vec3 right=length(tangent)>.0001?normalize(tangent):anchor;
 vec3 up=cross(sight,right);
 phase=atan(dot(right,cross(normal,anchor)),dot(right,anchor));
 opening=abs(cosine);
 float ratio=R/D;
 sideSign=cosine<0.?-1.:1.;
 vec2 extent=vec2(6.5,max(2.8,6.5*opening+.48));
 // Project the lens around the apparent limb of the spherical core.
 float limbScale=inversesqrt(max(.0001,1.-ratio*ratio));
 impact=position.xy*extent;
 float nearScale=max(.08,1.-1.03*ratio);
 vec3 proxy=(center+R*limbScale*(right*impact.x+up*impact.y))*nearScale;
 gl_Position=projectionMatrix*vec4(proxy,1.);
 #include <logdepthbuf_vertex>
}`;

const lensFragment=`
#include <logdepthbuf_pars_fragment>
uniform sampler2D field;
uniform float time,detail;
varying vec2 impact;
varying float opening,phase,sideSign;

// Analytic thin-disk approximation. Compress the far image toward the
// photon ring, leaving the near image free to pass in front of the shadow.
float plasma(float r,float az,float blur){
 float shear=1./sqrt(max(1.,r*r*r));
 // Periodic flow with bounded shear keeps the lanes stable in long sessions.
 float a=az+phase-.21*time+.75*shear*sin(az+phase-.29*time+2.*r);
 float u=log(max(r,.5));
 vec2 orbit=vec2(cos(a),sin(a));
 float eddy=texture2D(field,.014*orbit+vec2(u*.026,time*.00065)).r-.5;
 float lane=u+.045*eddy+.012*sin(3.*a+u*6.);
 float coarse=texture2D(field,vec2(lane*.118,.022*orbit.y+.012*orbit.x+time*.001)).r;
 float fine=detail<1.5?coarse:texture2D(field,vec2(lane*.39,.049*orbit.x+time*.0016)).r;
 float v=.55*coarse+.3*fine+.15*(eddy+.5);
 if(detail>2.)v+=.16*(texture2D(field,vec2(lane*.93,.092*orbit.y-time*.002)).r-.5);
 return mix(.52,v,blur);
}
vec3 fire(float energy){
 vec3 bright=vec3(1.8,.46,.062)*energy*mix(vec3(.27,.025,.009),vec3(1.),smoothstep(0.,1.5,energy));
 bright+=vec3(.35,.55,.42)*max(energy-1.65,0.);
 return 1.-exp(-bright);
}
void main(){
 #include <logdepthbuf_fragment>
 vec2 p=impact;
 p.y*=sideSign;
 // Match the angular silhouette of the sphere during close passes.
 float b=length(p);
 float shadow=b;
 float pixel=max(fwidth(shadow),.001);
 float edge=sqrt(max(0.,1.-opening*opening));
 float tilt=sqrt(opening*opening+.0025);
 float crossFade=smoothstep(.0,.09,opening);
 float farSide=mix(smoothstep(0.,.52,abs(p.y)),smoothstep(0.,.52,p.y),crossFade);
 float bend=farSide*(1.-tilt)*exp(-3.4*max(b-1.,0.));
 vec2 q=vec2(p.x,p.y/(tilt+bend));
 float r=length(q);
 float width=min(.26,fwidth(r));
 float gap=abs(shadow-1.012);
 if(b>6.45|| (b>2.72&&r>6.4))discard;
 float beam=1.-.23*edge*p.x/max(b,.01);
 float halo=exp(-gap*6.)*.38*smoothstep(.72,1.,shadow);
 float ring=.015/max(pixel,.015)*exp(-gap/max(.012,pixel*.61));
 float arc=max(0.,shadow-1.);
 float echo=exp(-arc*7.)*smoothstep(.98,1.02,shadow);
 float fade=smoothstep(1.29-width,1.54+width,r)*(1.-smoothstep(3.6,6.26,r));
 float az=atan(q.y*crossFade,q.x+.00001);
 float grain=.52;
 if(fade>0.&&width<.19)grain=plasma(max(1.2,r),az,1.-smoothstep(.018,.19,width));
 float density=.19+3.3*grain*grain;
 float heat=exp(-.79*max(0.,r-1.5));
 // Only the refracted far image belongs to the optical pass.
 float beamLight=beam*density*fade*heat*smoothstep(.03,.22,bend);
 float arcGrain=.48;
 if(arc<.62&&detail>1.)arcGrain=texture2D(field,vec2(arc*.56+.005*sin(az*4.+time*.6),.017*cos(az)+time*.001)).r;
 float secondary=echo*(.25+1.4*arcGrain)*(.55+.45*farSide);
 float glow=.21*exp(-abs(p.y)*2.9-b*.4)*smoothstep(.88,1.15,b);
 float window=1.-smoothstep(2.1,2.68,b);
 float fringe=.115*exp(-abs(b-2.38)*37.)*arcGrain;
 float bloom=(halo+secondary+ring*3.9)*window;
 float lower=smoothstep(.12,.88,-p.y)*crossFade*edge;
 float echoLight=lower*exp(-abs(arc-.32)*19.)*(.32+arcGrain)*window;
 bloom*=mix(1.,.10,lower);
 float light=2.15*beamLight+beam*(bloom+echoLight)+glow*(1.-smoothstep(3.7,6.3,r))+fringe;
 vec3 col=fire(light)+vec3(.016,.003,.0006)*(glow+halo)*window;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;

// A closed, tapered annulus. Both faces, the inner rim and the outer rim
// have actual world depth. The opaque horizon occludes the far side.
function diskGeometry(radius){
 const xyz=[],idx=[],segments=128;
 const profile=[[1.29,0],[1.42,.05],[2.2,.086],[4,.073],[6.26,0],[4,-.073],[2.2,-.086],[1.42,-.05]];
 const n=profile.length;
 for(let i=0;i<segments;i++){
  const angle=i*Math.PI*2/segments;
  for(let j=0;j<n;j++){
   const [r,z]=profile[j],a=i*n,b=(i+1)%segments*n,k=(j+1)%n;
   xyz.push(radius*r*Math.cos(angle),radius*r*Math.sin(angle),radius*z);
   idx.push(a+j,a+k,b+j,b+j,a+k,b+k);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setIndex(idx);g.computeBoundingSphere();
 return g;
}
const diskVertex=`
#include <common>
#include <logdepthbuf_pars_vertex>
uniform float radius;
varying vec3 orbitPos;
void main(){
 orbitPos=position/radius;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`;
const diskFragment=`
#include <logdepthbuf_pars_fragment>
uniform sampler2D field;
uniform float time,detail;
varying vec3 orbitPos;
const float phase=0.;
${lensFragment.slice(lensFragment.indexOf('float plasma('),lensFragment.indexOf('void main()'))}
void main(){
 #include <logdepthbuf_fragment>
 float r=length(orbitPos.xy);
 float angle=atan(orbitPos.y,orbitPos.x);
 float grain=plasma(r,angle,1.-smoothstep(.018,.19,fwidth(r)));
 float fade=smoothstep(1.29,1.54,r)*(1.-smoothstep(3.6,6.26,r));
 float energy=2.15*(.19+3.3*grain*grain)*fade*exp(-.79*max(0.,r-1.5));
 gl_FragColor=vec4(fire(energy)*.67,1.);
 #include <colorspace_fragment>
}`;
export function createBlackHole(body,axis=diskAxis){
 const radius=body.r;
 const root=new T.Mesh(new T.SphereGeometry(radius,40,24),new T.MeshBasicMaterial({color:0,toneMapped:false}));
 root.userData.body=body;
 const uniforms={radius:{value:radius},axis:{value:axis},detail:{value:2},time:{value:0},field:{value:plasmaField()}};
 const shared={uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};
 const material=new T.ShaderMaterial({...shared,vertexShader:diskVertex,fragmentShader:diskFragment,side:T.DoubleSide});
 material.forceSinglePass=true;
 const disk=new T.Mesh(diskGeometry(radius),material);
 disk.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
 disk.raycast=()=>{};
 disk.name='Accretion disk';
 const lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...shared,vertexShader,fragmentShader:lensFragment}));
 lens.name='Photon ring and gravitational lensing';
 lens.geometry.boundingSphere=new T.Sphere(new T.Vector3(),radius*10);
 lens.raycast=()=>{};
 root.add(disk,lens);
 body.blackHoleMaterial=material;
 return root;
}
export function updateBlackHole(body,time){
 if(body.blackHoleMaterial)body.blackHoleMaterial.uniforms.time.value=time;
}

// Compatibility renderer: draw the far lanes first, then the shadow and near lanes.
const diskAxis=new T.Vector3(.2,.96,.18).normalize();
const lineOfSight=new T.Vector3(),screenAxis=new T.Vector3(),inverseCamera=new T.Quaternion();
export function drawBlackHole(ctx,body,px,py,r,time=0,camera){
 if(!(r>0))return;
 let tilt=.18,roll=.205;
 if(camera&&body.mesh){
  lineOfSight.subVectors(camera.position,body.mesh.position).normalize();
  tilt=diskAxis.dot(lineOfSight);
  inverseCamera.copy(camera.quaternion).invert();
  screenAxis.crossVectors(diskAxis,lineOfSight).applyQuaternion(inverseCamera);
  roll=Math.atan2(-screenAxis.y,screenAxis.x);
 }
 const k=Math.max(.05,Math.abs(tilt)),sign=tilt<0?-1:1;
 const lanes=r<6?6:r<36?13:26;
 ctx.save();
 ctx.translate(px,py);ctx.rotate(roll);
 const halo=ctx.createRadialGradient(0,0,r*.88,0,0,r*2.55);
 halo.addColorStop(0,'#ffba4f99');halo.addColorStop(.24,'#ff730836');halo.addColorStop(1,'#ff440000');
 ctx.fillStyle=halo;ctx.fillRect(-3*r,-3*r,6*r,6*r);
 function drawLanes(far){
  for(let i=lanes;i>=0;i--){
   const u=i/lanes,d=1.38+4.65*u;
   const flicker=.5+.5*Math.sin(i*3.85+time*2/d);
   const h=d*k+(far?(1-k)*(1.04+u*.7):0);
   ctx.lineWidth=Math.max(.65,r*4.9/lanes*(far?1:k+.07));
   ctx.strokeStyle=u<.11?'#fff3bc':u<.3?'#ffc04a':u<.6?'#ff7615':'#cc3905';
   ctx.globalAlpha=(1-u)*(.48+.46*flicker);
   ctx.beginPath();
   const start=far===(sign>0)?Math.PI:0;
   ctx.ellipse(0,0,d*r,h*r,0,start,start+Math.PI);
   ctx.stroke();
  }
 }
 drawLanes(true);
 ctx.globalAlpha=1;ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);
 ctx.fillStyle='#020101';ctx.fill();
 ctx.strokeStyle='#ffe7a6';ctx.lineWidth=Math.max(.7,.036*r);ctx.stroke();
 ctx.globalAlpha=.38*(1-k);ctx.beginPath();
 ctx.arc(0,0,1.29*r,0,Math.PI*2);ctx.strokeStyle='#ffa643';ctx.stroke();
 drawLanes(false);
 ctx.restore();
}
