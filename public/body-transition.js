import {writeUI} from './localization.js?v=187';
import * as T from './vendor/three.module.js';

const art = {enter:'./arrival.webp',leave:'./departure.png'};
const css = `
#travelScreen{position:fixed;inset:0;z-index:2147483600;overflow:hidden;background:#02040a center/cover no-repeat;color:white;pointer-events:auto;text-align:center;font:400 clamp(15px,3.6vmin,32px)/1.15 "Fredoka One",sans-serif;text-shadow:0 2px 6px #000,0 0 20px #000;isolation:isolate}
#travelScreen canvas{position:absolute;bottom:0;left:0;width:100%;height:43%;pointer-events:none}
#travelScreen div{position:absolute;left:0;width:100%;animation:travelRise .32s ease-out both}
#travelScreen .heading{top:40%;margin-top:-.575em;font-size:min(10vmin,11vw,104px);white-space:nowrap}
#travelScreen .edition{top:calc(40% + min(6.5vmin,7.15vw,68px))}
#travelScreen .travelCaption{bottom:calc(max(4%,env(safe-area-inset-bottom)) + 3.6vmin);z-index:2;display:block;color:#fff;font-size:clamp(16px,3.5vmin,32px);text-shadow:0 2px 4px #000,0 0 8px #000,0 0 16px #000}
#travelScreen .track{bottom:max(4%,env(safe-area-inset-bottom));left:4%;width:92%;height:clamp(3px,.52vmin,6px);overflow:hidden;border-radius:10px;background:#ffffff59;box-shadow:0 1px 5px #0008}
#travelScreen .travelFill{display:block;background:white;width:100%;height:100%;border-radius:inherit;transform-origin:left center;transform:scaleX(0);animation:travelFill 3s linear forwards}
@keyframes travelRise{from{opacity:0;transform:translateY(5vmin)}to{opacity:1;transform:translateY(0)}}
@keyframes travelFill{to{transform:scaleX(.94)}}
`;

function showGlobe(root,body,job){
 const renderer=job.renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 camera.position.z=4;
 const source=body.mesh?.material;
 const material=job.material=new T.MeshLambertMaterial({color:source?.color??body.color??0xffffff});
 const geometry=job.geometry=new T.SphereGeometry(1,64,40);
 const globe=new T.Mesh(geometry,material);
 const sun=new T.DirectionalLight(0xfff7ed,2.8);
 sun.position.set(-3,4,2);
 scene.add(globe,sun,new T.AmbientLight(0xcadfff,.55));
 root.prepend(renderer.domElement);
 // Keep the gameplay texture and its GPU lifetime independent of this renderer.
 if(source?.map?.image){
  material.map=job.map=source.map.clone();
  material.map.needsUpdate=true;
 }else if(body.texture){
  job.map=new T.TextureLoader().load('./textures/'+body.texture,map=>{
   if(job.closed)return;
   map.colorSpace=T.SRGBColorSpace;
   material.map=map;
   material.color.set(0xffffff);
   material.needsUpdate=true;
  });
 }
 const start=performance.now();
 let w,h;
 function draw(now){
  if(job.closed)return;
  const width=root.clientWidth,height=root.clientHeight*.43;
  if(width&&height){
   if(w!==width||h!==height){
    w=width;h=height;
    const scale=Math.min(devicePixelRatio,1.5,1600/w);
    renderer.setSize(w*scale,h*scale,false);
    const radius=Math.min(w*.58,h*1.75);
    camera.left=-w/(2*radius);camera.right=-camera.left;
    camera.top=1.04;camera.bottom=camera.top-h/radius;
    camera.updateProjectionMatrix();
   }
   globe.rotation.y=(now-start)*Math.PI/10000;
   renderer.render(scene,camera);
  }
  job.frame=requestAnimationFrame(draw);
 }
 draw(start);
}

export class BodyTransition{
 constructor(){
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  this.element=document.createElement('div');
  this.element.id='bodyTransition';
  this.element.hidden=true;
  this.element.setAttribute('aria-hidden','true');
  document.body.append(this.element);
  this.terrain=document.createElement('div');
  this.terrain.id='terrainTransitionFade';this.terrain.setAttribute('aria-hidden','true');
  document.body.append(this.terrain);
  this.images={};
  for(const [key,url] of Object.entries(art)){
   const image=this.images[key]=document.createElement('img');image.src=url;
  }
 }
 setTerrainFade(opacity){this.terrain.style.opacity=String(opacity)}
 get loading(){return !!this.job&&!this.job.fading}
 terrainProgress(enabled){
  this.play('leave',{name:'Terrain'})
  const root=this.job?.root
  if(!root)return ()=>{}
  writeUI(root.querySelector('.travelCaption'),enabled?'Loading New Terrain...':'Restoring Original Terrain...')
  const fill=root.querySelector('.travelFill')
  fill.style.animation='none'
  let done=0
  return fraction=>{done=Math.max(done,Math.min(1,fraction));fill.style.transform='scaleX('+done+')'}
 }
 play(direction,body){
  this.dispose();
  this.element.dataset.direction=direction;
  this.element.dataset.body=body.name;
  const root=document.createElement('section');
  // Non-visual DOMs cannot present or advance a travel animation.
  if(!root.animate)return;
  root.id='travelScreen';root.setAttribute('role','status');
  root.style.backgroundImage='url('+art[direction]+')';
  root.innerHTML='<div class="heading">The Zero Gravity</div><div class="edition">Web Edition</div><div class="travelCaption"></div><div class="track"><i class="travelFill"></i></div>';
  writeUI(root.querySelector('.travelCaption'),(direction==='enter'?'Entering ':'Leaving ')+body.name);
  document.body.append(root);
  const job=this.job={root,direction,body,started:performance.now()};
  Promise.resolve(this.images[direction].decode?.()).catch(()=>{}).then(()=>job.artReady=true);
  if(direction==='enter')try{showGlobe(root,body,job)}catch(error){console.warn('Travel preview unavailable',error)}
 }
 rendered(surface,transition,stream,cache){
  const job=this.job;
  if(!this.loading)return;
  if((job.direction==='enter')!==surface.active||surface.active&&surface.body!==job.body)return this.dispose();
  if(!job.artReady||performance.now()-job.started<3000)return;
  if(surface.active){
   if(transition.texturePending||transition.cover.phase!=='idle')return;
   if(transition.cover.mode==='ground'&&stream.loadingVisible)return;
  }else{
   const key=job.body.texture;
   if(key&&cache.enabled&&cache.wanted?.has(key)&&!cache.cache.has(key)&&!cache.failed.has(key))return;
  }
  job.fading=true;
  job.root.querySelector(".travelFill").animate([{transform:"scaleX(.94)"},{transform:"scaleX(1)"}],{duration:180,fill:"forwards"});
  const fade=job.root.animate([{opacity:1},{opacity:0}],{delay:180,duration:440,easing:'ease-in',fill:'forwards'});
  fade.onfinish=()=>{if(this.job===job)this.dispose()};
 }
 dispose(){
  const job=this.job;if(!job)return;
  this.job=null;job.closed=true;
  cancelAnimationFrame(job.frame);
  job.root.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
  job.root.remove();
  job.geometry?.dispose();job.material?.dispose();job.map?.dispose();
  job.renderer?.dispose();job.renderer?.forceContextLoss();
 }
}
