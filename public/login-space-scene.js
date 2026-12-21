import * as T from './vendor/three.module.js';
import {bodies} from './catalog.js';
import {makeWorld,makeShip,glow} from './visuals.js';
import {updateStarEffects} from './star-effects.js';
import {atmosphereProfile} from './atmosphere-profiles.js?v=119';
import {entryLayout,dragAngle,entryCameraStep} from './entry-backdrop.js';
import {gameLifecycle} from './game-lifecycle.js?v=290';

const TAU=Math.PI*2;
const SKY_ART='./textures/milky_way.jpg';
const SHIP_POSE={pitch:-.12,yaw:-2.12,roll:.43};

// The globe-mode tangent-height scattering shader, adapted to the login planet's
// actual radius and center. It only illuminates rays outside the solid surface.
function globeLimb(body){
 const palette=atmosphereProfile(body);
 return new T.Mesh(new T.SphereGeometry(1.045,96,64),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,toneMapped:false,
  uniforms:{sunDirection:{value:new T.Vector3(.62,.55,1).normalize()},limbTint:{value:new T.Color(palette.rim)},horizonTint:{value:new T.Color(palette.air[1])},planetCenter:{value:new T.Vector3()},planetRadius:{value:1}},
  vertexShader:`varying vec3 worldPoint;
  void main(){worldPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sunDirection,limbTint,horizonTint,planetCenter;uniform float planetRadius;varying vec3 worldPoint;
  void main(){vec3 ray=normalize(worldPoint-cameraPosition);vec3 center=planetCenter-cameraPosition;float along=dot(center,ray);
  if(along>0.&&dot(center,center)-along*along<planetRadius*planetRadius)discard;
  vec3 tangent=cameraPosition+ray*max(0.,along)-planetCenter;float height=max(0.,length(tangent)-planetRadius);
  vec3 n=normalize(tangent);float rim=exp(-height/(planetRadius*.009));float day=smoothstep(-.2,.35,dot(n,normalize(sunDirection)));
  vec3 color=mix(limbTint,horizonTint,pow(rim,5.)*.24);float glow=rim*(.14+1.25*day);
  gl_FragColor=vec4(color*(1.3+1.8*rim),glow);
  #include <colorspace_fragment>
  }`
 }));
}

// A soft, camera-facing additive ribbon that starts exactly at a model socket.
// Its length is independent of frame rate or the size of a history buffer.
function exhaustRibbon(parent,{width,length,engine=false,phase=0}){
 const count=48,positions=[],uvs=[],indices=[];
 for(let i=0;i<=count;i++){const u=i/count;for(const v of [0,1]){positions.push(0,0,u);uvs.push(u,v)}if(i<count){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);
 const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
 uniforms:{trailTime:{value:0},trailLength:{value:length},trailWidth:{value:width},phase:{value:phase},engine:{value:engine?1:0}},
 vertexShader:`uniform float trailTime,trailLength,trailWidth,phase,engine;varying vec2 trailUV;void main(){
 float u=uv.x;trailUV=uv;float flow=sin(u*18.-trailTime*4.+phase)*u;
 vec3 p=vec3(flow*.16,flow*.22,trailLength*u);
 vec4 view=modelViewMatrix*vec4(p,1.);vec3 axis=normalize((modelViewMatrix*vec4(0.,0.,1.,0.)).xyz);
 vec3 right=normalize(cross(axis,normalize(-view.xyz))+vec3(.00001));
 float scale=length((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);
 float shape=mix(.72+u*.55,(.76+.55*sin(u*3.14159))*pow(1.-u,.55),engine);
 view.xyz+=right*(uv.y*2.-1.)*trailWidth*shape*scale;
 gl_Position=projectionMatrix*view;}`,
 fragmentShader:`uniform float trailTime,phase,engine;varying vec2 trailUV;void main(){
 float u=trailUV.x,v=abs(trailUV.y*2.-1.);
 float halo=pow(max(0.,1.-v),2.0),core=exp(-v*v*26.);
 float flicker=.85+.15*sin(u*70.-trailTime*18.+phase);
 float fade=pow(max(0.,1.-u),mix(.65,1.15,engine))*(1.-smoothstep(.86,1.,u));
 vec3 tint=mix(vec3(.05,.48,1.),vec3(.88,1.,1.),core);
 gl_FragColor=vec4(tint,clamp((halo*.62+core*.76)*fade*flicker,0.,1.));}`
 });
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=8;parent.add(mesh);return mesh;
}
export function createLoginScene(root){
 const doc=root.ownerDocument,win=doc.defaultView;
 const mobile=win.matchMedia('(pointer: coarse)').matches;
 const renderer=new T.WebGLRenderer({alpha:false,antialias:!mobile,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.LinearToneMapping;renderer.toneMappingExposure=1.28;renderer.autoClear=false;
 const canvas=renderer.domElement;
 canvas.className='entryBackdrop';canvas.setAttribute('aria-hidden','true');
 const hit=doc.createElement('div');hit.className='entryBackdropDrag';hit.setAttribute('aria-hidden','true');
 root.prepend(hit,canvas);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,240);
 camera.position.z=24;
 const skyScene=new T.Scene(),skyCamera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 skyCamera.position.z=2;
 const sky=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xffffff,depthWrite:false,toneMapped:false}));
 skyScene.add(sky);
 const light=new T.DirectionalLight(0xfff4de,2.55);
 light.position.set(7,8,14);scene.add(light,new T.AmbientLight(0xcbdfff,1.25));
 const owned=new Set(),loader=new T.TextureLoader();
 let disposed=false,elapsed=0,last=null,ready=false,shipReady=false,skyReady=false,worldReady=0;
 const cloudOffset={value:0};
 const load=(url,done)=>{
  const map=loader.load(url,value=>{if(disposed){value.dispose();return}done(value)},undefined,()=>{if(!disposed)console.warn('Login texture unavailable:',url)});
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());owned.add(map);return map;
 };
 const heightAt=z=>2*(camera.position.z-z)*Math.tan(T.MathUtils.degToRad(camera.fov/2));
 const place=(obj,p,z)=>{const h=heightAt(z);obj.position.set((p.x-.5)*h*camera.aspect,(.5-p.y)*h,z)};
 function world(name){
  // Clone catalog data: the shared factory assigns clouds to the descriptor.
  const data={...bodies.find(b=>b.name===name),r:1};
  const mesh=makeWorld(data,1);mesh.name='Login '+name;
  scene.add(mesh);
  if(data.clouds?.material.map)owned.add(data.clouds.material.map);
  if(name!=='Sun')load('./textures/'+(name==='Earth'?'earth.jpg':data.texture),map=>{
   mesh.material.map=map;mesh.material.color.set(0xffffff);mesh.material.needsUpdate=true;
   if(name==='Earth'){
    // Combine the shipped high-resolution ground map with cloud detail from
    // the current in-game cloudy Earth artwork.
    load('./textures/'+data.texture,cloud=>{
     mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.loginCloudMap={value:cloud};shader.uniforms.loginClearMap={value:map};shader.uniforms.loginCloudOffset=cloudOffset;
      shader.fragmentShader='uniform sampler2D loginCloudMap,loginClearMap;uniform float loginCloudOffset;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
       vec2 cloudUV=vec2(fract(vMapUv.x+loginCloudOffset),vMapUv.y);
       vec3 cloudy=texture2D(loginCloudMap,cloudUV).rgb;
       vec3 clear=texture2D(loginClearMap,cloudUV).rgb;
       float white=min(cloudy.r,min(cloudy.g,cloudy.b));
       float baseWhite=min(clear.r,min(clear.g,clear.b));
       float mask=smoothstep(.025,.39,white-baseWhite)*smoothstep(.11,.48,white);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.97,1.),mask*.88);
      `);
     };mesh.material.customProgramCacheKey=()=> 'login-earth-cloud-detail';mesh.material.needsUpdate=true;worldReady++;
    });
   }else worldReady++;
  });
  return {mesh,data};
 }
 const earth=world('Earth'),moon=world('Moon'),sun=world('Sun');
 // Replace only Earth's distant-world rim, retaining the existing cloud mesh.
 const oldRim=earth.mesh.children.find(o=>o.material?.isShaderMaterial);
 if(oldRim){earth.mesh.remove(oldRim);oldRim.geometry.dispose();oldRim.material.dispose()}
 const limb=globeLimb(earth.data);earth.mesh.add(limb);
 if(earth.data.clouds)earth.data.clouds.visible=false;
 // Keep the in-game stellar effects, adding a local luminous corona and hot core.
 sun.mesh.material.color.set(0xfff5cb);
 const corona=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffa72e,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 corona.scale.setScalar(sun.mesh.userData.renderRadius*5.8);sun.mesh.add(corona);
 const hotCore=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff4bd,transparent:true,opacity:.94,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));
 hotCore.scale.setScalar(sun.mesh.userData.renderRadius*2.5);sun.mesh.add(hotCore);
 const rig=makeShip();rig.ship.name='Login SolarFlare';scene.add(rig.ship);
 rig.ship.visible=false;rig.ship.rotation.set(SHIP_POSE.pitch,SHIP_POSE.yaw,SHIP_POSE.roll,'YXZ');
 const shipBase=new T.Vector3(),ribbons=[];
 for(const [i,flame] of rig.flames.entries()){
  const ribbon=exhaustRibbon(rig.exhaust,{width:.65,length:22,engine:true,phase:i*2.4});
  ribbon.position.copy(flame.position);ribbons.push(ribbon);
 }
 const wingRibbons=[0,1].map(i=>exhaustRibbon(rig.exhaust,{width:.22,length:36,phase:i*3.1}));
 ribbons.push(...wingRibbons);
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
  for(const [body,key,z] of [[earth,'earth',0],[moon,'moon',-24],[sun,'sun',-92]]){
   const p=layout[key],height=heightAt(z);
   place(body.mesh,p,z);
   let r=p.diameter*height/2;
   if(key==='earth'){
    // Project the sphere's tangent, not its center, to preserve the requested
    // left gap and diameter even for an off-axis perspective camera.
    const depth=camera.position.z-z,tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
    const k=p.diameter*tan;r=depth*k/Math.sqrt(1+k*k)/1.045;
    const left=(2*.025-1)*camera.aspect*tan;
    body.mesh.position.x=left*depth+r*1.045*Math.sqrt(1+left*left);
   }
   body.mesh.scale.setScalar(r/(key==='sun'?body.mesh.userData.renderRadius:1));
  }
  limb.material.uniforms.planetCenter.value.copy(earth.mesh.position);limb.material.uniforms.planetRadius.value=earth.mesh.scale.x;
  place(rig.ship,layout.ship,7);shipBase.copy(rig.ship.position);
  const shipHeight=heightAt(7),scale=Math.min(layout.ship.width*shipHeight/modelWidth,layout.ship.height*shipHeight/modelHeight);
  rig.ship.scale.setScalar(scale);
  rig.model.position.copy(modelCenter).negate();
  rig.exhaust.position.copy(rig.model.position);
  // Independent fixed background camera: use the higher-resolution game sky
  // photograph at its native aspect, with no crop from camera overscan or spin.
  const a=sky.material.map?.image?.width/sky.material.map?.image?.height||2;
  skyCamera.left=-camera.aspect;skyCamera.right=camera.aspect;skyCamera.updateProjectionMatrix();
  sky.scale.set(2.28*Math.max(a,camera.aspect),2.28*Math.max(1,camera.aspect/a),1);
  renderer.setPixelRatio(Math.min(win.devicePixelRatio||1,mobile?1.5:2,2560/w,1440/h));
  renderer.setSize(w,h,false);
  for(const ribbon of ribbons){
   const length=shipHeight*camera.aspect/Math.max(scale,.001);
   ribbon.material.uniforms.trailLength.value=ribbon===wingRibbons[0]||ribbon===wingRibbons[1]?Math.max(55,length*1.7):Math.max(36,length*1.1);
  }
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
  for(let i=0;i<wingRibbons.length;i++)wingRibbons[i].position.copy(rig.shipTrailTips[i]);
  shipReady=true;rig.ship.visible=true;sparks.visible=true;resize();
 });
 resize();
 const resetDrag=()=>{const id=drag?.id;drag=null;target={x:0,y:0};if(id!==undefined&&hit.hasPointerCapture?.(id))hit.releasePointerCapture(id)};
 const down=e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...current}};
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
  current=entryCameraStep(current,target,dt,!!drag);
  camera.rotation.set(-current.y,-current.x,0,'YXZ');camera.updateMatrixWorld();
  earth.mesh.rotation.y=3.10+elapsed*TAU/90;earth.mesh.rotation.z=-.075;
  cloudOffset.value=(elapsed/340)%1;
  moon.mesh.rotation.y=.35+elapsed*TAU/110;
  updateStarEffects(sun.mesh,elapsed*.085);
  if(shipReady){
   rig.ship.position.copy(shipBase);rig.ship.position.y+=Math.sin(elapsed*1.55)*.12;
   rig.ship.rotation.set(SHIP_POSE.pitch+Math.sin(elapsed*1.1)*.025,SHIP_POSE.yaw+Math.sin(elapsed*.8)*.028,SHIP_POSE.roll+Math.sin(elapsed*1.3)*.02,'YXZ');
   rig.ship.updateMatrixWorld(true);
   for(const [i,flame] of rig.flames.entries()){flame.visible=true;flame.scale.z=1.8+.25*Math.sin(elapsed*19+i*1.7);flame.material.opacity=.55;flame.material.color.setRGB(.65,1,1.35);flame.material.toneMapped=false}
   for(const [i,engine] of rig.engines.entries()){engine.visible=true;engine.scale.setScalar(2.4+.24*Math.sin(elapsed*16+i));engine.material.opacity=.98;engine.material.toneMapped=false}
   for(const ribbon of ribbons)ribbon.material.uniforms.trailTime.value=elapsed;
   for(let i=0;i<points;i++){const p=particles[i],age=(p.phase+elapsed*p.speed)%1,spread=.12+age*.42;positions[i*3]=p.side*.7+p.x*spread;positions[i*3+1]=-.58+p.y*spread;positions[i*3+2]=4.2+age*8;}
   particleGeo.attributes.position.needsUpdate=true;
  }
  renderer.clear();renderer.render(skyScene,skyCamera);renderer.clearDepth();renderer.render(scene,camera);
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
  disposeTree(skyScene);disposeTree(scene);for(const map of owned)map.dispose();
  // Shared model/glow/stellar maps remain valid for the gameplay renderer.
  canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);
  renderer.dispose();renderer.forceContextLoss();canvas.remove();hit.remove();
 }};
}
