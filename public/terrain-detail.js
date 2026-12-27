import * as T from './vendor/three.module.js';
import {earthBiome,biomeSample} from './earth-biomes.js?v=122';
const enabled={value:1};let texture;
export function setTerrainDetailEnabled(value){enabled.value=value?1:0}
export function terrainKind(body,x,z){if(body.name==='Earth'){const biome=earthBiome(x,z);return biome.sound==='sand'?1:biome.sound==='snow'?2:0}return /ice|snow/i.test(body.type+' '+body.name)||['Pluto','Europa','Enceladus','Eris','Triton','Haumea','Makemake','Ixion','Varuna'].includes(body.name)?2:3}
// Pack the four seamless detail maps in RGBA. A single filtered sample
// blends the appropriate channels with the terrain's existing biome weights.
export function terrainDetailTexture(){
 if(texture)return texture;
 const w=256,data=new Uint8Array(w*w*4);
 const hash=(x,y)=>((Math.imul(x+17,73856093)^Math.imul(y+5,19349663))>>>0)%101/100-.5;
 function noise(x,y,step){
  const a=Math.floor(x/step),b=Math.floor(y/step),n=w/step;
  const u=x/step-a,v=y/step-b,c=(a+1)%n,d=(b+1)%n;
  return (hash(a,b)*(1-u)+hash(c,b)*u)*(1-v)+(hash(a,d)*(1-u)+hash(c,d)*u)*v;
 }
 const byte=x=>Math.round(Math.min(255,Math.max(0,x)));
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4,u=x*Math.PI/128,v=y*Math.PI/128;
  const grain=hash(x,y),fine=noise(x,y,4),mid=noise(x,y,16),broad=noise(x,y,32);
  const vein=Math.abs(mid+.42*broad+.24*fine);
  data[k]=byte(176+89*grain+61*fine+58*mid+45*broad);
  data[k+1]=byte(179+35*grain+24*mid+15*Math.sin(14*v+2*Math.sin(3*u)+2*fine));
  data[k+2]=byte(180+24*grain+18*fine+26*broad+9*Math.sin(7*v+3*u+4*mid));
  data[k+3]=byte(181+54*grain+51*fine+64*mid+42*broad-68*Math.max(0,1-vein*17));
 }
 // Bake small impact bowls and their raised rims into the rock channel.
 // Wrapping the stamps keeps tile boundaries continuous without extra draws.
 for(let i=0;i<145;i++){
  const cx=Math.floor((hash(i,31)+.5)*w),cy=Math.floor((hash(i,61)+.5)*w);
  const r=2+Math.floor(15*(hash(i,97)+.5)**4);
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   const d=Math.hypot(x,y)/r;
   if(d>=1)continue;
   const k=4*(((cy+y+w)%w)*w+(cx+x+w)%w)+3;
   const rim=Math.max(0,1-Math.abs(d-.78)*5);
   data[k]=byte(data[k]+rim*48-(1-d)*62+(y-x)*rim*19/r);
  }
 }
 texture=new T.DataTexture(data,w,w);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;
 texture.needsUpdate=true;
 texture.name='Shared grass/sand/snow/rock detail atlas';
 return texture;
}
export function addTerrainDetail(geometry,body){
 const p=geometry.attributes.position;
 const uv=new Float32Array(p.count*2),weights=new Uint8Array(p.count*4),kinds=new Uint8Array(p.count);
 const earth=body.name==='Earth',kind=earth?0:body.volcanic?3:terrainKind(body,0,0);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),height=p.getY(i);
  uv[2*i]=x/5;
  uv[2*i+1]=z/5;
  const sample=earth?biomeSample(x,z):null;
  const local=earth?(sample.biome.sound==='sand'?1:sample.biome.sound==='snow'?2:0):kind;
  const blend=earth?Math.round(sample.blend*255):255;
  weights[i*4]=255-blend;
  weights[i*4+local]+=blend;
  kinds[i]=local;
  if((earth||body.oceanWorld)&&height<-.4){
   weights.fill(0,i*4,i*4+4);
   weights[i*4+1]=255;
   kinds[i]=1;
  }
 }
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 geometry.setAttribute('terrainWeights',new T.BufferAttribute(weights,4,true));
 geometry.setAttribute('terrainKind',new T.BufferAttribute(kinds,1));
 return geometry;
}
export function terrainMaterial(body=null,lightweight=false){
 const options={vertexColors:true,map:terrainDetailTexture()};
 const material=lightweight?new T.MeshLambertMaterial(options):new T.MeshStandardMaterial({...options,roughness:1});
 if(body&&body.name!=='Earth'&&terrainKind(body,0,0)===3&&!body.oceanWorld)
  material.defines={...material.defines,REGOLITH:1};
 material.onBeforeCompile=shader=>{
  shader.uniforms.terrainDetails=enabled;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 terrainWeights;
   varying vec4 vTerrainWeights;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   vTerrainWeights=terrainWeights;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   varying vec4 vTerrainWeights;
   uniform float terrainDetails;`).replace('#include <map_fragment>',`
   float grain=dot(texture2D(map,vMapUv),vTerrainWeights);
   #ifdef REGOLITH
    float dust=texture2D(map,vMapUv*.243+vec2(.37,.13)).a;
    grain=mix(grain,dust,.43);
   #endif
   diffuseColor.rgb*=mix(1.0,grain*1.44,terrainDetails);`);
 };
 if(body?.volcanic){const previous=material.onBeforeCompile;material.onBeforeCompile=shader=>{previous(shader);shader.uniforms.lavaStrength={value:body.volcanic};shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 lavaXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nlavaXZ=position.xz;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 lavaXZ;uniform float lavaStrength;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
vec2 lp=lavaXZ*.055;vec2 li=floor(lp);vec2 lf=fract(lp);float nearest=10.;float second=10.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 cell=vec2(float(x),float(y));vec2 id=li+cell;vec2 jitter=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);vec2 delta=cell+jitter-lf;float dist=dot(delta,delta);if(dist<nearest){second=nearest;nearest=dist;}else second=min(second,dist);}
float fissure=(1.-smoothstep(.008,.035,second-nearest))*lavaStrength;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.035,.008),fissure*.65);totalEmissiveRadiance+=vec3(2.4,.22,.008)*fissure;`);};}
material.customProgramCacheKey=()=> 'tzg-terrain-detail-v328-'+(body?.volcanic||0);return material}
