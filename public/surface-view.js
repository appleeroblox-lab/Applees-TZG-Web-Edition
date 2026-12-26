import {selectBody} from './drift/state.js'
import {configureSkyTexture} from './sky-texture.js?v=194';
import {starEffectStyle} from './star-settings.js?v=194';
import {starShineColor} from './star-colors.js?v=192';
import {TerrainClouds} from './terrain-clouds.js?v=170';
import {biomeColor} from './earth-biomes.js?v=122';
import {PlanetTransition} from './planet-transition.js?v=170';
import {installCloudDetail} from './graphics-detail.js?v=182';
import {TOWER_PARTS} from './launch-tower.js?v=104';
import {PlanetBases} from './planet-bases.js?v=170';
import {addTerrainDetail,terrainMaterial} from './terrain-detail.js?v=122';
import {NightAurora} from './night-aurora.js?v=168';
import {createSurfaceRoads} from './surface-roads.js?v=170';
import {buildGasInterior,ensureGasClouds,gasCloudPosition} from './gas-interior.js?v=105';
import {graphicsPolicy} from './graphics-policy.js?v=182';
import {cloudProfile,applyAtmosphericFog,upperSkyState,setAtmosphereStars} from './atmosphere-effects.js?v=170';
import {PAD_RADIUS,PAD_SIGN} from './surface-layout.js';
import * as T from './vendor/three.module.js';
import {glow} from './visuals.js?v=194';
import {surfaceHeight,atmosphere} from './surface.js?v=170';
import {SurfaceSky} from './surface-sky.js?v=194';
import {terrainColor} from './surface-palette.js';
import {EarthEnvironment,protoEarthState} from './earth-environment.js?v=170';
import {applySurfaceLighting} from './lighting.js?v=110';
export class SurfaceView{
 constructor(session,bodies=[]){this.session=session;this.scene=new T.Scene();this.bases=new PlanetBases(this.scene,session);this.aurora=new NightAurora(this.scene);this.session.aurora=this.aurora;this.scene.userData.surface=session;this.celestial=new SurfaceSky(session,bodies);this.scene.add(this.celestial.group);this.environment=new EarthEnvironment();try{this.environment.restore(JSON.parse(localStorage.getItem('zero-gravity-earth-environment')))}catch{}this.body=null;this.transition=new PlanetTransition(this);this.session.planetView=this.transition;this.cloudTime=0;this.minerals=new T.Group();this.scene.add(this.minerals);this.spaceMap=null;this.fill=new T.HemisphereLight(0xc5dfff,0x3c4030,1.35);this.scene.add(this.fill);this.sun=new T.DirectionalLight(0xffedce,3);this.sun.position.set(-400,700,-300);this.scene.add(this.sun)}
 setSky(map){configureSkyTexture(map);this.spaceMap=map;setAtmosphereStars(this,map);if(this.earthSky){this.earthSky.material.uniforms.stars.value=map;this.earthSky.material.uniforms.hasStars.value=1;}if(this.body&&!atmosphere(this.body))this.build()}
 ensureAtmosphereClouds(count){
  const profile=cloudProfile(this.body);
  for(let i=this.atmoClouds.length;i<count;i++){
   const cloud=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:profile.color,transparent:true,opacity:profile.opacity,depthWrite:false,fog:false}));
   cloud.scale.set(profile.width,16,profile.width*.5);
   cloud.material.userData.terrainCloud=true;
   cloud.visible=false;
   cloud.userData.cloudOwner=null;
   cloud.userData.cloudChunk=null;
   installCloudDetail(cloud.material);
   this.atmoClouds.push(cloud);
   if(this.body.name==='Earth')this.earthClouds.push(cloud);
   this.minerals.add(cloud);
  }
 }
 build(){this.earthVisualState=null;this.transition.reset();const group=this.minerals;group.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(m.map?.userData?.surfaceOwned)m.map.dispose();m.dispose()}});group.clear();this.cloudField=null;this.session.terrainClouds=[];this.earthSky=null;this.skyDome=null;this.earthClouds=[];this.atmoClouds=[];this.gasClouds=[];this.dust=[];this.core=null;this.session.padSign=null;this.body=this.session.body;this.baseGround=null;this.session.stream?.clear();
 this.session.drift=selectBody(this.body);
 this.bases.build(null);this.celestial.build();if(!this.body)return;if(!this.body.solid){buildGasInterior(this,glow);return}this.celestial.group.visible=true;const air=atmosphere(this.body);this.scene.background=new T.Color(air?.[0]||'#02040b');this.scene.fog=air?new T.Fog(air[1],1800,6500):new T.Fog('#25272b',45,158);
 if(air){const sky=new T.Mesh(new T.SphereGeometry(9000,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(air[0])},bottom:{value:new T.Color(air[1])},spaceBlend:{value:0},spaceEdge:{value:.66},spaceFull:{value:.95},spaceHaze:{value:.24},stars:{value:this.spaceMap},hasStars:{value:this.spaceMap?1:0}},vertexShader:'varying vec3 v;varying vec2 starUV;void main(){v=position;starUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 bottom;uniform float spaceBlend;uniform float spaceEdge;uniform float spaceFull;uniform float spaceHaze;uniform float hasStars;uniform sampler2D stars;varying vec3 v;varying vec2 starUV;void main(){float h=max(0.,normalize(v).y);vec3 sky=mix(vec3(.002,.004,.009),mix(bottom,top,pow(h,.6)),spaceHaze);if(hasStars>.5)sky+=texture2D(stars,starUV).rgb;gl_FragColor=vec4(mix(mix(bottom,top,pow(h,.6)),sky,spaceBlend*smoothstep(spaceEdge,spaceFull,normalize(v).y+.215*spaceBlend*spaceBlend)),1.);}'}));group.add(sky);this.skyDome=sky;if((this.body.blackHoleHost&&this.body.hasAtmosphere)||this.body.name==='Earth'||this.body.proto&&this.body.terrainBase==='Earth'){this.earthSky=sky;sky.material.uniforms.skyRotation={value:0};sky.material.uniforms.night={value:0};sky.material.uniforms.sunDirection={value:new T.Vector3(0,1,0)};sky.material.uniforms.twilight={value:0};sky.material.uniforms.stars={value:this.spaceMap};sky.material.uniforms.hasStars={value:this.spaceMap?1:0};sky.material.vertexShader='varying vec3 v;varying vec2 starUV;void main(){v=position;starUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';sky.material.fragmentShader='uniform float skyRotation;uniform vec3 top;uniform vec3 bottom;uniform vec3 sunDirection;uniform float twilight;uniform float night;uniform float spaceBlend;uniform float spaceEdge;uniform float spaceFull;uniform float spaceHaze;uniform float hasStars;uniform sampler2D stars;varying vec3 v;varying vec2 starUV;void main(){vec3 sd=normalize(v);float cr=cos(skyRotation),sr=sin(skyRotation);sd.xy=mat2(cr,-sr,sr,cr)*sd.xy;vec2 rotatedUV=vec2(fract(atan(sd.z,-sd.x)/6.28318530718),.5+asin(clamp(sd.y,-1.,1.))/3.14159265359);float h=max(0.,normalize(v).y);vec3 color=mix(bottom,top,pow(h,.6));float horizontal=max(.001,length(v.xz));float facing=pow(max(0.,dot(v.xz/horizontal,normalize(sunDirection.xz+vec2(.0001)))),8.);float band=exp(-pow((normalize(v).y-.025)/.16,2.))*twilight*facing;color=mix(color,vec3(1.,.28,.055),band*.72);if(hasStars>.5)color+=texture2D(stars,rotatedUV).rgb*night*.65*smoothstep(0.,.2,h);vec3 space=mix(vec3(.002,.004,.009),mix(bottom,top,pow(h,.6)),spaceHaze);if(hasStars>.5)space+=texture2D(stars,rotatedUV).rgb;color=mix(color,space,spaceBlend*smoothstep(spaceEdge,spaceFull,normalize(v).y+.215*spaceBlend*spaceBlend));gl_FragColor=vec4(color,1.);\n#include <colorspace_fragment>\n}';}}
 else if(this.spaceMap){const sky=new T.Mesh(new T.SphereGeometry(9000,32,20),new T.MeshBasicMaterial({map:this.spaceMap,side:T.BackSide,depthWrite:false,toneMapped:false,fog:false}));group.add(sky);this.skyDome=sky}
 if(air&&!this.body.noClouds&&!this.session.drift?.earth){this.ensureAtmosphereClouds(24);this.cloudField=new TerrainClouds(this.atmoClouds,this.session)}if(this.session.drift)return;group.children[0].userData.terrain=true;const add=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m},steel=new T.MeshStandardMaterial({color:0x35424c,metalness:.5,roughness:.6}),paint=new T.MeshBasicMaterial({color:0xf6c35f});
 const centerPad=add(new T.CylinderGeometry(PAD_RADIUS,PAD_RADIUS,.55,64),steel,0,.275,0);centerPad.name='Center launch pad';centerPad.userData.launchPad=true;const ring=add(new T.TorusGeometry(PAD_RADIUS*.71,.18,6,64),paint,0,.57,0);ring.rotation.x=Math.PI/2;for(const x of [-1,1]){add(new T.BoxGeometry(.25,.04,10),paint,x*3,.58,0);add(new T.BoxGeometry(6,.04,.25),paint,0,.58,0)}
 for(let i=0;i<20;i++){const t=i/20*Math.PI*2;add(new T.CylinderGeometry(.12,.2,.3,8),new T.MeshBasicMaterial({color:0x7df7e0}),Math.cos(t)*(PAD_RADIUS-1),.7,Math.sin(t)*(PAD_RADIUS-1))}
 if(this.body.proto)return;
 group.add(createSurfaceRoads(this.body));
 if(this.body.name==='Earth'){for(let i=0;i<5;i++){const x=80+i*35;add(new T.BoxGeometry(25,12+i*2,40),new T.MeshStandardMaterial({color:0x6c7d85,roughness:.8}),x,6+i,25);add(new T.BoxGeometry(25.5,.6,40.5),steel,x,12+i*2,25)}for(const part of TOWER_PARTS)add(new T.BoxGeometry(...part.size),part.paint?paint:steel,...part.position)}
 this.dust=[];for(let i=0;i<32;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:air?0xc6b999:0x96938e,transparent:true,opacity:0,depthWrite:false}));sprite.userData.seed=i;group.add(sprite);this.dust.push(sprite)}
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#102635';ctx.fillRect(0,0,512,128);ctx.fillStyle='#d7f6ff';ctx.textAlign='center';ctx.font='28px Fredoka';ctx.fillText(this.body.name.toUpperCase()+' / PAD 01',256,58);ctx.font='17px Fredoka';ctx.fillText('SURFACE OPERATIONS',256,91);const texture=new T.CanvasTexture(c);texture.userData.surfaceOwned=true;const board=new T.Group();board.name='Pad 01 sign board';board.position.set(PAD_SIGN.x,0,PAD_SIGN.z);board.rotation.y=PAD_SIGN.yaw;group.add(board);for(const x of [-3.4,3.4]){const post=new T.Mesh(new T.BoxGeometry(.22,4.2,.22),steel.clone());post.position.set(x,2.1,0);board.add(post)}const backing=new T.Mesh(new T.BoxGeometry(9.5,2.8,.22),steel.clone());backing.position.y=4.1;const sign=new T.Mesh(new T.PlaneGeometry(9,2.4),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));sign.name='Pad sign text';sign.userData.padSignText=true;sign.position.set(0,4.1,.13);board.add(backing,sign);this.session.padSign=board;
 }
 updateEarth(){const state=this.session.orbitLight||this.session.earthEnvironment;if(!state)return;this.scene.background.copy(state.top);if(this.scene.fog){this.scene.fog.color.copy(state.horizon);this.scene.fog.near=Math.min(state.fogNear,this.session.terrainFog?.near??45);this.scene.fog.far=Math.min(state.fogFar,this.session.terrainFog?.far??158)}if(this.earthSky){const u=this.earthSky.material.uniforms;u.skyRotation.value=(1-T.MathUtils.smoothstep(this.session.altitude,1900,3000))*(state.hour-6)/24*Math.PI*2;this.session.earthSkyRotation=u.skyRotation.value;u.top.value.copy(state.top);u.bottom.value.copy(state.horizon);u.night.value=state.night*(1-state.cloud);u.sunDirection.value.copy(state.sun);u.twilight.value=this.session.orbitLight?0:(1-Math.min(1,Math.abs(state.sun.y)/.32))*(1-state.cloud*.7)}for(const [i,cloud] of (this.earthClouds||[]).entries()){cloud.material.color.setRGB(.014+.793*state.day,.029+.851*state.day,.062+.86*state.day);cloud.material.opacity=.18+state.cloud*.62;cloud.scale.x=(180+Math.sin(i)*80)*(1+state.cloud*2);cloud.scale.z=90*(1+state.cloud*2)}for(const item of this.session.skyBodies||[]){
 if(this.body.blackHoleHost&&this.body.hasAtmosphere){
  item.direction.copy(state.sun);
  if(item.body.parent===this.body.name)item.direction.negate();
  if(item.mesh)item.mesh.visible=item.direction.y>-(item.radius/6000);
 }else if(item.body.type==='STAR'){item.direction.copy(state.sun);if(item.mesh)item.mesh.material.color.copy(state.sunColor).multiplyScalar(1-state.cloud*.75);}else if(this.body.proto&&item.body.terrainBase==='Theia'){const a=(state.hour-6)/24*Math.PI*2;item.direction.copy(item.baseDirection).applyAxisAngle(new T.Vector3(0,0,1),a);}else if(item.body.name==='Moon'){const a=(state.hour-6)/24*Math.PI*2+Math.PI;item.direction.set(Math.cos(a),Math.sin(a),.3).normalize()}if(item.mesh){item.mesh.position.copy(item.direction).multiplyScalar(item.skyDistance||6000);if(item.body.type==='STAR'||(item.body.name==='Moon'||item.body.terrainBase==='Theia'))item.mesh.visible=item.direction.y>-.025;if(item.halo){item.halo.material.color.copy(starShineColor(item.body));if(item.shine){item.shine.material.color.copy(starShineColor(item.body));item.shine.material.opacity=starEffectStyle(item.visualRadius).flareOpacity*(1-state.cloud*.8);}item.halo.material.opacity=starEffectStyle(item.visualRadius).bloomOpacity*(.65+state.day*.35)*(1-state.cloud*.8);item.mesh.scale.y=1-Math.max(0,1-Math.abs(state.sun.y)*8)*.16}}}}
 updateCrew(){if(this.arms)this.arms.visible=false;}
 update(time,rig,dt=0){if(this.body!==this.session.body)this.build();const protoEarth=!!this.body?.proto&&this.body.terrainBase==='Earth',earth=this.body?.name==='Earth'||protoEarth,orbit=this.transition.cover.mode==='orbit';if(earth){if(!orbit||!this.earthVisualState)this.earthVisualState=protoEarth?protoEarthState(this.environment.sample()):this.environment.sample();this.session.earthEnvironment=this.earthVisualState;}else{this.earthVisualState=null;this.session.earthEnvironment=null;}if(this.body?.blackHoleHost&&this.body.hasAtmosphere){
  this.orbitClock??=new EarthEnvironment({weather:'Clear'});
  this.orbitClock.hour=this.environment.hour;
  const state=this.orbitClock.sample(),air=atmosphere(this.body);
  // Dim the same atmosphere at dusk. Earth sunsets have a separate color curve.
  state.top.set(air[0]).multiplyScalar(.025+.975*state.day);
  state.horizon.set(air[1]).multiplyScalar(.035+.965*state.day);
  state.ground.set(air[2]).multiplyScalar(.1+.9*state.day);
  this.session.orbitLight=state;
 }else this.session.orbitLight=null;
 applySurfaceLighting(this);this.updateEarth();this.aurora.update(time,this.session,this.session.earthEnvironment);applyAtmosphericFog(this);const cap=upperSkyState(this.body,this.session.pos.y,this.session.exitHeight),skyUniforms=this.skyDome?.material.uniforms;if(skyUniforms?.spaceBlend){skyUniforms.spaceBlend.value=cap.progress;skyUniforms.spaceHaze.value=.24*(1-cap.progress);skyUniforms.spaceEdge.value=cap.edge;skyUniforms.spaceFull.value=cap.full;}this.cloudTime+=dt*(1+(this.session.earthEnvironment?.wind||0)*.6);
 // Grow the existing pools on demand when switching quality without rebuilding the world.
 const policy=graphicsPolicy(this.quality);
 if(this.cloudField&&this.atmoClouds.length<policy.clouds)this.ensureAtmosphereClouds(policy.clouds);
 if(this.gasClouds?.length&&this.gasClouds.length<policy.clouds)ensureGasClouds(this,glow,policy.clouds);
 const cloudDetail=this.mobile?(policy.mobileDetail??Math.min(2,policy.planetDetail)):policy.planetDetail;
 for(const [i,cloud] of (this.gasClouds||[]).entries()){cloud.visible=i<policy.clouds;gasCloudPosition(i,this.cloudTime,cloud.position)}this.session.atmosphereTime=this.cloudTime;for(const cloud of this.atmoClouds||[]){const u=cloud.material.userData.cloudDetail;if(u){u.cloudDetail.value=cloudDetail;u.cloudClock.value=time;}}if(this.skyDome)this.skyDome.position.copy(this.session.crew?.onFoot?this.session.crew.pos:this.session.pos);const s=this.session,power=s.phase==='flying'?Math.min(1,.35+Math.abs(s.flight.input.y||0)*.65):s.phase==='descending'?.4:0;for(const [i,p] of (this.dust||[]).entries()){const a=i*2.4+time*.5,r=(time*8+i*2)%35;p.position.set(s.pos.x+Math.sin(a)*r,surfaceHeight(s.pos.x,s.pos.z)+.8+r*.045,s.pos.z+Math.cos(a)*r);p.scale.setScalar(2+r*.4);p.material.opacity=power*Math.max(0,1-s.altitude/60)*(1-r/35)*.3}for(const flame of rig.verticalFlames||[]){flame.visible=false;flame.scale.y=(1+Math.sin(time*40)*.12)*power;flame.material.opacity=.55*power} }
}
