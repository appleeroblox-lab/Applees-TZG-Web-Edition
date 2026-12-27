import {installTraining,guestState} from './first-flight.js';
let training;
import {MiningLift} from './mining-lift.js';
import {signedAltitude,caveCameraBlocked} from './cave-layout.js';
import {showResource,releaseResource} from './resource-models.js';
import {CaveView} from './cave-view.js';
import {flightWarning} from './flight-warning.js';
import {stellarSession} from './stellar-session.js?v=325.12';
import {durabilityHUD,notifications} from './stellar-hud.js?v=325.15';
import {showTerrainWelcome} from './drift/welcome.js'
import {terrain as terrainState} from './drift/state.js'
import {selectBody} from './drift/state.js'
import {underwater,seatPlayers} from './drift/switch.js'
import {installAnnouncementInbox} from './announcement-inbox.js?v=311';
import {multiplayerPaint} from './multiplayer-network.js';
import {installMultiplayer} from './multiplayer.js?v=309';
import {gameLifecycle} from './game-lifecycle.js?v=290';
import {storedGuestName} from './guest-profile.js';
import {installRuntimeVersions,installUpdateCheck} from './runtime-versions.js?v=285';
import {HomeExperiment,applyCharacterColor,applyCharacterFace,applyShipPaint} from './home-experiment.js?v=242';
import {installFlightAutosave} from './flight-autosave.js?v=220';
import {readFlightSave,writeFlightSave} from './flight-save.js?v=213';
import {installGyroControls} from './device-gyro.js?v=207';
import {ProtoSystem} from './proto-system.js?v=195';
import {PROTO_SYSTEM,TIME_TUNNEL_SECONDS,temporalNavigationAllowed,createProtoBodies} from './proto-data.js?v=195';
import {configureSkyTexture} from './sky-texture.js?v=194';
import {installLeaveGame} from './leave-game.js?v=182';
import {WorldLabelDepth} from './world-label-depth.js?v=182';
import {installUpdateIcons} from './update-icons.js?v=185';
import {installRestartFade} from './restart-fade.js?v=187';
import {closeChatDialogs} from './chat-dialog.js?v=187';
import {recoverMenuDialogs,menuMotion,menuVisible,showMenu,hideMenu} from './menu-motion.js?v=187';
import {CockpitLook} from './cockpit-look.js?v=182';
import {installTNTIgnitePrompt} from './tnt-ignite-prompt.js?v=181';
import {mountAtGrip} from './character-grip.js?v=180';
import {OnFootCamera,corridorFraction} from './on-foot-camera.js?v=189';
import {CapsuleCharacter} from './capsule-character.js?v=189';
import {installOnFootControls} from './on-foot-controls.js?v=184';
import {AchievementTracking} from './achievement-tracking.js?v=174';
import {Achievements} from './achievements.js?v=187';
let achievementTracking=null;
import {warmShipHull,shipCameraHit} from './ship-hull-collision.js?v=170';
import {setSystemLock,unlockPanel} from './system-unlock-ui.js?v=169';
import {NeonLights} from './neon-lights.js?v=190';
import {migrateSystems,SYSTEM_ORDER,systemLabel,systemUnlockQuote,systemUnlocked,canUnlockSystem} from './system-unlocks.js?v=168';
import {chatDialog} from './chat-dialog.js?v=187';
import {ExperimentalController} from './experimental/bridge.js?v=189';
import {installMapSettings,mapSettings} from './map-settings.js?v=194';
import {installUITheme} from './ui-theme.js?v=151';
import {starVisualRadius} from './star-size.js?v=170';
import {ShipCameraModes,SHIP_CAMERA_MODES,SHIP_CAMERA_NAMES} from './ship-camera-modes.js?v=171';
import {installSettingsAppearance,syncRangeFill} from './settings-appearance.js?v=155';
import {WarpTunnel,WarpShipMotion,warpWhiteFade} from './warp-effects.js?v=132';
import {SurfaceMinimap} from './minimap.js?v=187';
import {canLandHere,advanceLocalDay} from './atmospheric-flight.js?v=168';
import {updateSurfaceAir} from './spherical-atmosphere.js?v=168';
import {surfaceFrame} from './surface-frame.js';
import {ShipFlightEffects,ensureTrailsControl} from './ship-flight-effects.js?v=182';
import {applyGraphicsDetail,installStarDetail} from './graphics-detail.js?v=182';
import {hasAtmosphere,hasGlobeMode,LANDING_MESSAGE} from './atmospheric-flight.js?v=168';
import {installMenuSizes} from './menu-sizes.js?v=144';
import {ensureGraphicsControls} from './graphics-controls.js?v=194';
import {destinationOffset,destinationLightYears} from './warp-pricing.js?v=105';
import {payFreeCamera,installFreeCameraConfirmation} from './free-camera.js?v=105';
import {installUpdateLogs} from './update-logs.js?v=285';
import {installCaptureMethods,installVideoRecorder} from './game-capture.js?v=200';
import {installScreenshot} from './game-screenshot.js?v=102';
import {AsteroidBelts} from './asteroid-belts.js?v=105';
import {SurfaceCollisions} from './surface-collision.js?v=170';
import {applyShipBlast,ShipRespawnStation} from './ship-respawn.js?v=182';
import {iconButton} from './ui-icons.js?v=91';
import {surfaceGravity as mapGravity} from './surface.js?v=170';
import {installDeviceSettings} from './device-settings.js?v=194';
import {installLocalization,writeUI} from './localization.js?v=187';
let devicePreferences=null,restoringDevicePreferences=false;
import {PlayerAccount} from './player-account.js?v=187';
import {cloudInventory} from './cloud-save.js?v=171';
import {SupabaseDebugService} from './supabase-debug.js?v=156';
import {supabaseConfig} from './supabase-config.js?v=61';
import {installControlSizes} from './control-sizes.js?v=109';
import {GlobalShadows} from './global-shadows.js?v=190';
import {biomeWeather,earthBiome,biomeDestination} from './earth-biomes.js?v=122';
import {installMobileInput} from './mobile-input.js';
import {GroundWeather} from './ground-weather.js?v=170';
import {underWeatherClouds} from './weather-state.js?v=170';
import {beginDestruction,respawnAtEarth,remoteBreakup} from './ship-destruction.js?v=325.12';
import {DebugMenu} from './debug-menu.js?v=188';
import {rotateSubjectOrbit,shipCameraSubject,placeSubjectOrbit,ORBIT_MIN,ORBIT_MAX} from './subject-camera.js';
import {padHeightAt} from './surface-layout.js';
import {installTouchButtons} from './touch-buttons.js?v=57';
import {keyboardCode,pressKeyboardKey,releaseKeyboardKey} from './keyboard-input.js';
import {rotationSpeed} from './ship-rotation.js';
import {BodyTransition} from './body-transition.js?v=320';
import {Forestry} from './forestry.js?v=182';
import {nearbyPlanetUp,stabilizeCameraHorizon} from './camera-horizon.js?v=140';
import {updateWarpHUD} from './warp-hud.js';
import {graphicsPolicy,GRAPHICS_MODES} from './graphics-policy.js?v=182';
import {TradeUI} from './trade-ui.js';
import {Building} from './building.js?v=325.15';
import {SurfaceStream} from './surface-streaming.js?v=293';
import * as T from './vendor/three.module.js';
import {bodies,earth,AU} from './catalog.js?v=100';
import {Flight,V,attitude,clearance,safeArrival} from './flight.js?v=170';
import {TerrainManager,surfacePadding,terrainHeight} from './terrain.js';
import {CompatibilityRenderer} from './compatibility.js?v=194';
import {Economy,TRADER} from './economy.js?v=170';
import {createHeldMesh} from './held-items.js';
import {createShovel} from './tool-models.js';
import {Prospecting,makePickaxe} from './prospecting.js?v=325.15';
import {InventoryUI} from './inventory-ui.js?v=91';
import {getGameSound,loginMusicVisible,ambienceFor,installAudioSettings} from './sound.js?v=321.18';
import {Crew} from './crew.js?v=180';
import {setupIcons} from './icons.js';
import {SurfaceSession,surfaceHeight} from './surface.js?v=170';
import {SurfaceView} from './surface-view.js?v=194';
import {DEFAULT_EXPOSURE,Explorer,formatSpeed} from './explorer.js?v=262';
import {TextureCache} from './textures.js?v=110';
import {updateReferenceHUD,hudNode,hudSet,hudClass,hudAttr} from './reference-hud.js?v=325.12';
import {SystemAtlas} from './atlas-3d.js?v=194';
import {ShipBoost} from './boost.js';
import {updateBlackHole} from './black-hole-effects.js?v=110';
import {holdVelocity,setSpeedCommand} from './speed-control.js?v=168';
import {skyProfile,illustratedGalaxySky} from './sky-profiles.js';
import {StarCameraMotion,updateStarEffects,positionRemoteStar} from './star-effects.js?v=194';
import {StellarGlare} from './stellar-glare.js?v=194';
import {PostEffects} from './post-effects.js?v=182';
import {EarthWeatherFX} from './earth-environment.js?v=170';
import {lightingProfile} from './lighting.js?v=110';
import {resolutionRatio,clampPanel,touchDevice,surfaceResolutionRatio} from './performance.js?v=182';
import {pickSpaceBody,meaningfulBodyLabel,labelFilterAllows,localMoonFamily,bodyLabelAllowed,labelProjection,labelOccluded} from './body-labels.js?v=170';
import {makeWorld,makeShip,makeStars,glow,random} from './visuals.js?v=194';
const $=id=>document.getElementById(id),touch=touchDevice(window.navigator),clamp=T.MathUtils.clamp;
ensureGraphicsControls(document);addEventListener('tzg-star-settings',()=>systemAtlas?.requestDraw());
let wasWalkingAirborne=false,stepAt=0,lastFootMaterial='grass';
let unlockedSystems=[],flightRestored=false,flightOwner=null;
const cloudAccounts=!!globalThis.location?.hostname;let playerAccount=null,accountLocked=cloudAccounts;
const mobileInput=installMobileInput(document,window);let keyboardFocused=true,resetTouchButtons;let homeExperiment=null;const pausedTest=key=>debugMenu?.perf?.off.has(key)===true;let debugMenu=null,shipLoss=null;let experimental=null;let proto=null;
const flight=new Flight(bodies),explorer=new Explorer(flight),keys={},move={x:0,y:0},look={x:0,y:0},pad={x:0,y:0,z:0,pitch:0,yaw:0,roll:0};
const surface=new SurfaceSession(flight),surfaceView=new SurfaceView(surface,bodies),crew=new Crew(surface);const caves=new CaveView(surfaceView.scene);const cockpitLook=new CockpitLook();const onFootCamera=new OnFootCamera(),capsuleCharacter=new CapsuleCharacter();let footControls,tntIgnitePrompt;const shipBoost=new ShipBoost();flight.maxSpeedC=50;flight.speedHold=true;flight.cruiseSpeed=0;flight.allowInterior=true;flight.strictSurface=true;
let economyData=null;if(!cloudAccounts)try{economyData=JSON.parse(localStorage.getItem('cosmic-economy-v8'))}catch{}
const bodyTransition=new BodyTransition();surfaceView.transition.onFade=opacity=>bodyTransition.setTerrainFade(opacity);
const economy=new Economy(bodies,economyData),sfx=getGameSound(document),prospecting=new Prospecting(economy,surface,crew,surfaceView);
const minimap=new SurfaceMinimap({surface,crew,flight,economy});new SurfaceCollisions(surface);const groundWeather=new GroundWeather(surfaceView);const surfaceStream=new SurfaceStream(surfaceView),building=new Building(economy,surface,crew,surfaceView,{toast,open});const respawnStation=new ShipRespawnStation(surface,crew,surfaceView.scene,{toast,save});const forestry=new Forestry(economy,surface,crew,surfaceStream);forestry.onCut=cutTree;let inventoryUI=null;const tradeUI=new TradeUI(economy,{sell:tradeMinerals});const effectStars=bodies.filter(b=>b.type==='STAR'),starMotion=new StarCameraMotion();const glare=new StellarGlare(),earthWeatherFX=new EarthWeatherFX(surfaceView.scene);let milkyMap=null,activeSkyKey='',alternateSky=null;
let gyroControls;
let target=earth,paused=false,cockpit=false,stableCamera=false,started=false,boostTouch=false,boostSelected=false,vertical=0,graphics=touch?'Low':'Medium',visited=new Set(['Earth']),layoutMode=false,lastSystem='';
let renderer,compatibility=false;
try{renderer=new T.WebGLRenderer({canvas:$('space'),antialias:!touch,logarithmicDepthBuffer:true,powerPreference:'high-performance'});}catch(e){compatibility=true;renderer=new CompatibilityRenderer($('space'),bodies);document.body.classList.add('compatibility');$('bootStatus').textContent='Compatibility renderer active · reduced visuals';}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.025,180000000);
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=DEFAULT_EXPOSURE;
const effects=new PostEffects(renderer);let globalShadow=!touch;try{const saved=JSON.parse(localStorage.getItem('zero-gravity-visual-settings'));if(saved){globalShadow=!!saved.globalShadow;}}catch{}
const ambient=new T.AmbientLight(0xdce8fa,.62);scene.add(ambient);const sunlight=new T.DirectionalLight(0xf5f8ff,2.8);scene.add(sunlight);
const spaceNeon=new NeonLights(scene),surfaceNeon=new NeonLights(surfaceView.scene);
const globalShadows=new GlobalShadows(renderer,[scene,surfaceView.scene],[sunlight,surfaceView.sun]);
const shipRig=makeShip(),ship=shipRig.ship;surface.shipRig=shipRig;scene.userData.shipRig=shipRig;scene.add(ship);const shipFlightFX=new ShipFlightEffects(shipRig,scene);const warpShipMotion=new WarpShipMotion(ship);scene.userData.warpShipTrails=warpShipMotion.trails;let shipTrails=true;const stars=makeStars(graphicsPolicy('Ultra Extreme+').stars);const starDetail=installStarDetail(stars);scene.add(stars);stars.visible=false;
for(const b of bodies){b.mesh=makeWorld(b,b.type==='STAR'?starVisualRadius(b,bodies):b.r);scene.add(b.mesh)}
const asteroidBelts=new AsteroidBelts(scene,bodies,AU);flight.asteroidField=asteroidBelts;
const terrain=new TerrainManager(bodies);let fpsAverage=60,adaptiveResolution=false,frameBudgetClock=0,lastTextureSystem='';
const textureCache=new TextureCache(bodies,touch?3:5);let textureClock=2,webglLost=false,sky=null;new T.TextureLoader().load(touch?'./textures/milky_way_mobile.jpg':'./textures/milky_way.jpg',map=>{map.colorSpace=T.SRGBColorSpace;configureSkyTexture(map);milkyMap=map;surfaceView.setSky(map);renderer.skyImage=map.image;sky=new T.Mesh(new T.SphereGeometry(24000,32,20),new T.MeshBasicMaterial({map,side:T.BackSide,color:0xffffff,toneMapped:false,depthWrite:false}));sky.renderOrder=-10;scene.add(sky);activeSkyKey='';stars.visible=false},undefined,()=>toast('Milky Way panorama could not load · reload to retry'));
// A local reference grid appears on landing. It stays tangent to the surface.
const landingGrid=new T.GridHelper(24,24,0x79bfd5,0x466373);landingGrid.material.transparent=true;landingGrid.material.opacity=.2;scene.add(landingGrid);
const warpGeo=new T.BufferGeometry(),warpPositions=new Float32Array(240*6),warpSeeds=[],wrand=random(94);for(let i=0;i<240;i++)warpSeeds.push([wrand()*Math.PI*2,12+wrand()*80,wrand()*450]);warpGeo.setAttribute('position',new T.BufferAttribute(warpPositions,3));const warpLines=new T.LineSegments(warpGeo,new T.LineBasicMaterial({color:0x9de7ff,transparent:true,opacity:.6,depthWrite:false}));warpLines.frustumCulled=false;scene.add(warpLines);const warpTunnel=new WarpTunnel(scene);
const cameraSubject=V(),cameraUp=V(0,1,0),orbitGround=(x,z)=>surfaceHeight(x,z)+padHeightAt(x,z)+.4;
const camQ=flight.q.clone(),cameraOffset=V(),shipUp=V(),temp=V(),clock=new T.Clock();let accumulator=0,uiClock=0,saveClock=0,orbitDistance=16;const shipCameras=new ShipCameraModes();
let pendingWarp=null,approvedWarp=null;
const flash=document.createElement('div');flash.id='warpFlash';document.body.append(flash);
const notice=notifications($('flightNotice'),sfx);
const stellar=stellarSession({flight,surface,crew,notice,warning:flightWarning(),
 temporal:()=>proto?.transit?(proto.toPast?'Proto Return Wormhole':'Temporal Exit'):null,
 travel:id=>{const body=bodies.find(b=>b.id===id);if(body){stop();enterSurface(body,true);save()}},
 correct:track=>{
  clearInputs();explorer.cancelOrbit();flight.cancel();
  const body=bodies.find(b=>b.id===track.body);
  if(body){if(surface.body!==body)enterSurface(body,true);return}
  if(surface.active){crew.reset();surface.body=null;terrain.clear();scene.add(ship)}
  flight.system=track.system;flight.pos.fromArray(track.pos);flight.q.fromArray(track.q);
  flight.vel.set(0,0,0);flight.throttle=flight.cruiseSpeed=0;syncThrottle();
 },
 hud:durabilityHUD($('durability'),notice)});
function toast(t){$('toast').textContent=t;notice.show(t)}
function distanceText(units){const km=Math.max(0,units)*100;if(km>=14959787)return (km/149597870.7).toFixed(2)+' AU';if(km>=1e6)return(km/1e6).toFixed(2)+' Gm';if(km>=1000)return(km/1000).toFixed(2)+' Mm';return km.toFixed(km<10?1:0)+' km'}
let unlockDialogOpen=false;
function requireSystemUnlock(system){if(proto?.past){if(system===PROTO_SYSTEM)return false;toast('Interstellar travel is unavailable in the past. Return through the wormhole.');return true;}if(system===PROTO_SYSTEM){toast('This destination can only be reached through a wormhole.');return true;}if(systemUnlocked(system,unlockedSystems))return false;showSystemUnlock(system);return true}
async function showSystemUnlock(system){
 if(training&&!training.unlock(system))return;if(unlockDialogOpen)return;unlockDialogOpen=true;clearInputs();
 const quote=systemUnlockQuote(system),missing=SYSTEM_ORDER.slice(0,SYSTEM_ORDER.indexOf(system)).find(id=>!unlockedSystems.includes(id)),available=canUnlockSystem(system,unlockedSystems);
 try{await chatDialog({title:'Unlock System',className:'systemUnlockDialog',content:unlockPanel({name:systemLabel(system),quote,previous:quote?systemLabel(missing||quote.previous):'',available,fp:economy.fp,rc:economy.rc}),submit:available?'Unlock System':'Previous system required',submitDisabled:!available||!quote||economy.fp<quote.fp||economy.rc<quote.rc,onSubmit:async()=>{
  if(!quote||!canUnlockSystem(system,unlockedSystems))throw Error('Unlock '+systemLabel(missing||quote?.previous||'Proxima')+' first.');
  if(playerAccount?.guest||globalThis.__tzgGuest){
   if(!training?.active()||system!=='Proxima')throw Error('Sign in to unlock systems and save your progress.');
   if(!available||economy.fp<quote.fp||economy.rc<quote.rc)throw Error('Not enough FP or RC.');
   economy.fp-=quote.fp;economy.rc-=quote.rc;unlockedSystems.push(system);economy.changed();
  }else
  if(cloudAccounts){if(!playerAccount?.ready)throw Error('Sign in and load your account first.');if(playerAccount.pricingVersion!==168)throw Error('System unlocks are temporarily unavailable. Please try again later.');const result=await playerAccount.cloud.serverMutation('tzg_system_unlock',{p_system:system},(state,before)=>{economy.fp+=state.fp-before.fp;economy.rc+=state.rc-before.rc;});unlockedSystems=migrateSystems(result.systems);}
  else{if(economy.fp<quote.fp||economy.rc<quote.rc)throw Error('Not enough FP or RC.');economy.fp-=quote.fp;economy.rc-=quote.rc;unlockedSystems.push(system);localStorage.setItem('tzg-system-unlocks-v327',JSON.stringify(unlockedSystems));economy.changed();}
  updateEconomyHUD();drawAtlas();save();toast(systemLabel(system)+' unlocked. Warp costs still apply.');
 }});}finally{unlockDialogOpen=false}
}
function setTarget(b,quiet=false){if(!b||!temporalNavigationAllowed(flight.system,b)){toast('Use the wormhole to travel between eras.');return false;}if(!quiet&&requireSystemUnlock(b.system))return false;target=b;$('targetName').textContent=b.name;$('targetType').textContent=b.type;$('targetDesc').textContent=b.desc;$('planetIcon').style.color=b.color;$('reticleLabel').textContent=b.name.toUpperCase();$('landBtn').disabled=!surface.active||!surface.body.solid;writeUI($('landBtn'),explorer.enabled?'↓ Surface':'↓ Land');$('lockStatus').textContent='TARGET LOCKED';if(!quiet)toast('Target locked · '+b.name)}
function scenePixelRatio(){
 if(pausedTest("resolution"))return Math.max(.2,testRatio*.5);
 const ratio=resolutionRatio(innerWidth,innerHeight,devicePixelRatio,graphics,touch);
 if(homeExperiment?.active&&touch)return ratio*.78;
 return surface.active?surfaceResolutionRatio(innerWidth,innerHeight,ratio,touch):ratio;
}
function applyGraphics(){const policy=graphicsPolicy(graphics);globalShadows.set(globalShadow&&!pausedTest('shadows'),graphics,touch);renderer.quality=graphics;surfaceView.quality=graphics;surfaceView.mobile=touch;const maxAnisotropy=renderer.capabilities?.getMaxAnisotropy?.()||4;textureCache.anisotropy=Math.min(maxAnisotropy,policy.anisotropy,touch?4:16);for(const map of textureCache.cache.values()){if(map.anisotropy!==textureCache.anisotropy){map.anisotropy=textureCache.anisotropy;map.needsUpdate=true;}}applyGraphicsDetail(bodies,graphics,touch,maxAnisotropy);$('graphicsDescription').textContent=policy.description;document.body.dataset.graphics=graphics.toLowerCase();const ratio=scenePixelRatio();if(Math.abs(renderer.getPixelRatio()-ratio)>.01)renderer.setPixelRatio(ratio);starDetail.starDetail.value=touch?Math.min(.12,policy.planetDetail*.05):policy.planetDetail*.06;stars.material.size=graphics==='Low'?4:graphics==='Medium'?6:8;stars.geometry.setDrawRange(0,policy.stars);textureCache.max=({Low:2,Medium:4,High:6,Ultra:8,'Ultra+':12}[graphics]||(policy.extreme?12:4));$('quality').value=graphics;$('graphicsPreset').value=graphics;$('graphicsSlider').value=GRAPHICS_MODES.indexOf(graphics);$('graphicsValue').textContent=graphics}

function save(silent=true){if(experimental?.isolated||proto?.loading||proto?.transit||proto?.engaged&&!proto?.past)return;if(cloudAccounts&&(!flightRestored||flightOwner!==playerAccount?.loadedId)&&!globalThis.__tzgGuest)return;if(restoringDevicePreferences)return;if(globalThis.__tzgGuest){devicePreferences?.save();return;}if(cloudAccounts&&!playerAccount?.loadedId){devicePreferences?.save();return;}devicePreferences?.save();groundWeather.persist();try{localStorage.setItem('zero-gravity-earth-environment',JSON.stringify(surfaceView.environment.serialize()));writeFlightSave(localStorage,cloudAccounts?playerAccount.loadedId:null,{version:6,temporal:flight.system===PROTO_SYSTEM?{version:1,owner:playerAccount?.loadedId||'local',velocity:flight.vel.toArray(),cruiseSpeed:flight.cruiseSpeed}:null,maxSpeedC:flight.maxSpeedC,surface:surface.serialize(),labelFilters,planetLabelsMode,pos:flight.pos.toArray(),q:flight.q.toArray(),system:flight.system,target:target.id,gear:flight.gear,assist:flight.assist,visited:[...visited],sensitivity:flight.sensitivity,rotationSpeed:flight.rotationSpeed,graphics,explorer:{enabled:explorer.enabled,exponent:explorer.exponent,fov:explorer.fov,exposure:explorer.exposure,adaptive:explorer.adaptive,labels:explorer.labels,paths:explorer.paths,timeScale:explorer.timeScale},parked:flight.landed?.id});persistEconomy();if(!silent)toast(cloudAccounts?'Flight settings saved · '+($('accountCloudStatus').textContent):'Flight saved on this device')}catch{if(!silent)toast('Your browser could not save the flight')}}
function resetAccountFlight(){
 if(proto){proto.snapshot=null;proto.abort();}
 flight.cancel();explorer.cancelOrbit();clearInputs();crew.inCave=false;crew.onFoot=false;
 routeActive=false;routeIndex=0;routeDelay=0;flight.event=null;
 boostSelected=false;boostTouch=false;Object.assign(shipBoost,new ShipBoost());
 flight.system=earth.system;flight.vel.set(0,0,0);flight.throttle=0;flight.cruiseSpeed=0;
 surface.enter(earth,true);explorer.enabled=false;target=earth;visited=new Set(['Earth']);
 cockpit=false;stableCamera=false;document.body.classList.remove('cockpit','warping');
 camQ.copy(flight.q);
}
function load(){if(globalThis.__tzgGuest||cloudAccounts&&!playerAccount?.loadedId)return false;try{const s=readFlightSave(localStorage,cloudAccounts?playerAccount.loadedId:null);if(!s)return;
 // A save on a retired outer planet resumes at the surviving base.
 const home=bodies.find(b=>b.system===s.system&&b.blackHoleHost&&b.type==='SIMULATED PLANET');
 if(home){
  if(!bodies.some(b=>b.id===s.target))s.target=home.id;
  if(s.surface&&!bodies.some(b=>b.id===s.surface.body)){
   s.surface={body:home.id,pos:[0,0,0],phase:'parked'};
   s.target=home.id;
  }
 }
 if(s.system==='Blackholes'){
  const old=bodies.find(b=>b.type==='BLACK HOLE'&&[b.id,b.name].includes(s.target))||bodies.find(b=>b.name==='Sagittarius A*');
  s.system=old.system;s.pos=[0,0,old.r*11];s.target=old.id;
 }
 const protoResume=s.system===PROTO_SYSTEM&&s.temporal?.version===1&&s.temporal.owner===(playerAccount?.loadedId||'local')&&s.pos?.length===3&&s.pos.every(Number.isFinite)&&s.q?.length===4&&s.q.every(Number.isFinite);if(s.system===PROTO_SYSTEM&&!protoResume)return false;if(protoResume&&!bodies.some(b=>b.proto))installProtoBodies(createProtoBodies(bodies));const b=bodies.find(b=>b.id===s.target);if(protoResume&&(b?.system!==PROTO_SYSTEM||s.surface&&!bodies.some(b=>b.id===s.surface.body&&b.system===PROTO_SYSTEM)))return false;if(!b||s.pos?.length!==3||!s.pos.every(Number.isFinite)||s.q?.length!==4||!s.q.every(Number.isFinite)||!bodies.some(b=>b.system===s.system))return;planetLabelsMode=s.planetLabelsMode==='overlap'?'overlap':'collision';if(s.labelFilters)Object.assign(labelFilters,s.labelFilters);flight.pos.fromArray(s.pos);flight.q.fromArray(s.q).normalize();flight.system=s.system;flight.gear=!!s.gear;flight.assist=s.assist!==false;flight.sensitivity=clamp(Number(s.sensitivity)||5,.3,6);flight.rotationSpeed=rotationSpeed(s.rotationSpeed??2);visited=new Set(s.visited||[]);graphics=GRAPHICS_MODES.includes(s.graphics)?s.graphics:'Medium';flight.maxSpeedC=clamp(Number(s.maxSpeedC)||50,1,50);target=b;if(s.explorer){Object.assign(explorer,{enabled:s.explorer.enabled!==false,adaptive:s.explorer.adaptive!==false,exponent:clamp(Number.isFinite(s.explorer.exponent)?s.explorer.exponent:.4,-5,14),fov:clamp(Number(s.explorer.fov)||60,15,100),exposure:clamp(Number(s.explorer.exposure)||DEFAULT_EXPOSURE,.2,2),labels:s.explorer.labels!==false,paths:!!s.explorer.paths,timeScale:clamp(Number(s.explorer.timeScale)||0,0,100)})}const parked=bodies.find(b=>b.id===s.parked);if(parked&&parked.solid&&parked.landable!==false&&parked.system===flight.system&&Math.abs(flight.pos.distanceTo(parked.pos)-parked.r-clearance)<1)flight.park(parked);explorer.enabled=false;if(s.surface)surface.restore(s.surface,bodies);else surface.body=null;if(!protoResume&&(!systemUnlocked(flight.system,unlockedSystems)||surface.active&&!systemUnlocked(surface.body.system,unlockedSystems))){crew.inCave=false;crew.onFoot=false;surface.enter(earth,true);flight.system='Sol';flight.vel.set(0,0,0);flight.nav=null;explorer.enabled=false;target=earth;queueMicrotask(()=>toast('Your saved system is locked. Returned to Earth; your inventory and currencies are kept.'))}else if(!protoResume&&!systemUnlocked(target.system,unlockedSystems))target=earth;if(protoResume){if(!surface.active&&s.temporal.velocity?.length===3&&s.temporal.velocity.every(Number.isFinite)){flight.vel.fromArray(s.temporal.velocity);flight.cruiseSpeed=clamp(Number(s.temporal.cruiseSpeed)||0,0,flight.maxSpeedC*2997.92458);}proto?.resume();}camQ.copy(flight.q);return true}catch{}}
let planetLabelsMode='collision';
const labelFilters={solar:true,asteroids:true,proxima:true,trappist:true,blackholes:true,clusters:true,galaxies:true,nebulae:true,other:true};
if(!cloudAccounts){try{const current=localStorage.getItem('tzg-system-unlocks-v327');unlockedSystems=migrateSystems(JSON.parse(current??localStorage.getItem('tzg-system-unlocks-v168'))||[],current===null)}catch{}flightRestored=true}if(!load())surface.enter(earth,true);if(surface.active)explorer.enabled=false;
applyGraphics();setTarget(target,true);$('shipRotationSpeed').value=flight.rotationSpeed;$('shipRotationSpeedValue').textContent=flight.rotationSpeed.toFixed(2)+'×';$('sensitivity').value=flight.sensitivity;$('sensitivityValue').textContent=flight.sensitivity.toFixed(1)+'×';$('assistCheck').checked=flight.assist;
function clearInputs(){for(const axis of Object.keys(pad))pad[axis]=0;Object.keys(keys).forEach(k=>delete keys[k]);move.x=move.y=look.x=look.y=0;vertical=0;boostTouch=false;document.querySelectorAll('.stick>div').forEach(n=>n.style.transform='none');Object.assign(flight.input,{x:0,y:0,z:0,pitch:0,yaw:0,roll:0,boost:false,brake:false})}
function stop(){if(experimental?.isolated){if(experimental.runtime?.transit)return toast('Debug warp cannot be cancelled; it restores the saved location on return.');if(experimental.runtime){experimental.runtime.physics.velocity.set(0,0,0);experimental.runtime.physics.throttle=0}return}sfx.play('stop');if(surface.active){toast('Keep at least 5 m/s inside bodies · choose Land to stop on the ground');return}routeActive=false;routeDelay=0;explorer.cancelOrbit();flight.cancel();$('throttle').value=0;syncThrottle();document.body.classList.remove('warping');toast('Navigation cancelled · holding position')}
function navigate(mode,fromRoute=false){if(experimental?.isolated)return toast('Return from the Experimental System before normal navigation.');if(surface.active){if(mode==='land'){const ready=surface.requestLand();return toast(!ready?(surface.landingDenial||'No clear landing area nearby · move to open ground'):surface.onGround?'Ship is resting on the ground':surface.landingTarget&&Math.hypot(surface.landingTarget.x-surface.pos.x,surface.landingTarget.z-surface.pos.z)>.1?'Guided landing · moving to nearby clear ground':'Guided descent engaged')}return toast('Space travel locked · launch and leave '+surface.body.name+' first')}if(mode==='land')return toast('Enter a landable body before using Land');if(!fromRoute){routeActive=false;routeDelay=0}explorer.cancelOrbit();clearInputs();flight.throttle=0;syncThrottle();if(!flight.navigate(target,mode)){if(flight.confirmationPending)return;routeActive=false;sfx.play('error');return toast(flight.lastDenial||'This world has no solid landing surface')};toast(mode==='land'?'Route set · guided landing on '+target.name:mode==='warp'?'Warp charging · '+target.name:'Approach route set · '+target.name)}
function handleEvent(e){if(!e)return;if(e.type==='arrive')training?.event('arrive',e.b);if(e.type==='starContact'){stellar.contact();return}
 if(e.type==='blackHoleContact'){predictImpact('Black Hole Collision');return;}if(e.type==='enter'){enterSurface(e.b);return}if(explorer.enabled&&e.type==='land'){const normal=flight.pos.clone().sub(e.b.pos).normalize();flight.pos.copy(e.b.pos).addScaledVector(normal,e.b.r+surfacePadding(e.b,normal)+.00002);flight.landed=null;}if(['arrive','land'].includes(e.type)){awardDiscovery(e.b);visited.add(e.b.name);updateJournal();save()}if(e.type==='land'&&!explorer.enabled)toast('Touchdown · '+e.b.name+' · use ↑ to launch');if(e.type==='launch')toast('Liftoff · you have control');if(['contact','hazard'].includes(e.type)&&performance.now()-(handleEvent.last||0)>3000){handleEvent.last=performance.now();sfx.play(e.type==='hazard'?'error':'boom');toast(e.type==='hazard'?'Extreme environment · safe distance restored':'Surface contact · deploy gear and slow down')}}
function updateJournal(){$('missionTitle').textContent=visited.size>=3?'The universe is yours':'Beyond the familiar';$('missionText').textContent=`${visited.size} worlds visited. ${visited.size>=3?'First expedition complete. Keep exploring.':'Visit three worlds to complete your first expedition.'}`}
function syncThrottle(){$('throttle').value=Math.round(flight.throttle*100);$('throttleValue').textContent=Math.round(flight.throttle*100)+'%'}
function inputFrame(){if(debugMenu?.typing()||/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)){clearInputs();return}if(!keyboardFocused)clearInputs();const shipKeys=!crew.onFoot&&!explorer.enabled;flight.input={x:(shipKeys?0:(keys.KeyD?1:0)-(keys.KeyA?1:0)+move.x)+pad.x,y:(shipKeys?0:(keys.Space?1:0)-(keys.ControlLeft||keys.ControlRight?1:0))+vertical+pad.y,z:(shipKeys?(keys.Space?1:0)-(keys.ControlLeft?1:0):(keys.KeyW?1:0)-(keys.KeyS?1:0)-move.y)+pad.z,pitch:(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0)+(shipKeys?(keys.KeyS?1:0)-(keys.KeyW?1:0):0)-look.y+pad.pitch,yaw:(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0)+(shipKeys?(keys.KeyA?1:0)-(keys.KeyD?1:0):0)-look.x+pad.yaw,roll:(keys.KeyQ?1:0)-(keys.KeyE?1:0)+pad.roll,boost:(boostSelected&&!crew.onFoot)||boostTouch||(!(crew.onFoot&&onFootCamera.enabled)&&(keys.ShiftLeft||keys.ShiftRight)),brake:!!(keys.KeyX||keys.PadBrake)};flight.input.boost=!!flight.input.boost&&Math.abs(flight.input.x)+Math.abs(flight.input.y)+Math.abs(flight.input.z)+Math.abs(flight.throttle)>0;const gyro=gyroControls?.axes();if(gyro){flight.input.pitch+=gyro.pitch;flight.input.yaw+=gyro.yaw}}
function isBlocked({allowTemporal=false}={}){return !!shipLoss||!lifecycle.active()||webglLost||!!homeExperiment?.active||(!allowTemporal&&!!proto?.transit)||accountLocked||!started||paused||document.hidden||document.body.classList.contains('restartFading')||!!document.querySelector('dialog[open]:not(#inventoryDialog):not(#accountDialog):not(#mapDialog):not(#dailyRewards):not(#achievementsMenu)')||layoutMode||($('rotatePrompt').classList.contains('visible'))}
let warpControlsLocked=false,experimentalWarpActive=false;
function closeGameMenus(){
 if($('chatPlayerProfile')&&!$('chatPlayerProfile').hidden)playerAccount?.profileView?.close();
 const chat=$('chatPanel');
 if(chat&&menuVisible(chat))$('chatClose')?.click();
 closeChatDialogs();
 if(playerAccount?.rewards?.opening)playerAccount.rewards.open();
 if($('friendsPanel')&&!$('friendsPanel').hidden)playerAccount?.friends?.close();
 if($('messageEditor')&&!$('messageEditor').hidden)playerAccount?.messageEditor?.close();
 if(debugMenu&&(!debugMenu.root.hidden||!debugMenu.authRoot.hidden))debugMenu.close();
 minimap?.closeMenu();
 closeHudPanels();
 if(homeExperiment)homeExperiment.closeMore();else hideMenu($('utilityMenu'));
 $('menuBtn').setAttribute('aria-expanded','false');
 document.querySelectorAll('dialog[open]').forEach(dialog=>closeDialog(dialog,true));
}

function setWarpControls(active){
 if(active===warpControlsLocked)return;
 warpControlsLocked=active;
 if(active)closeGameMenus();
 for(const element of document.querySelectorAll('#flightRight,#flightGauge,#touchControls,#shipPanel,#flightPad > button:not(#rollLeft,#rollRight)')){
  element.toggleAttribute('inert',active);
 }
}
function tunnelRollInput(){
 if(!keyboardFocused||debugMenu?.typing()||/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName))return 0;
 return Math.max(-1,Math.min(1,(keys.KeyQ?1:0)-(keys.KeyE?1:0)+pad.roll));
}
function sampleRenderBudget(frameSeconds){
 if(frameSeconds<=0||frameSeconds>.25||document.hidden||webglLost||window.__tzgFilePickerOpen){frameBudgetClock=0;return}
 fpsAverage+=(Math.min(120,1/frameSeconds)-fpsAverage)*Math.min(1,frameSeconds*4);
 if(debugMenu?.page==='performance'&&debugMenu.perf.allowed()||!adaptiveResolution||compatibility||(!started&&!homeExperiment?.active)){frameBudgetClock=0;return}
 // Respect the Adaptive Graphics switch. Require sustained headroom before recovering.
 if(graphicsPolicy(graphics).extreme){
  const ratio=renderer.getPixelRatio();
  if(fpsAverage<(touch?32:42)){
   frameBudgetClock=Math.max(0,frameBudgetClock)+frameSeconds;
   if(frameBudgetClock>=1.25){
    frameBudgetClock=0;
    if(ratio>.45)renderer.setPixelRatio(Math.max(.45,ratio*.88));
   }
  }else if(fpsAverage>55){
   frameBudgetClock=Math.min(0,frameBudgetClock)-frameSeconds;
   if(frameBudgetClock<=-5){
    frameBudgetClock=0;
    const next=Math.min(scenePixelRatio(),ratio*1.06);
    if(next>ratio+.01)renderer.setPixelRatio(next);
   }
  }else frameBudgetClock=0;
  return;
 }
 const threshold=touch?29:25;
 if(fpsAverage>=threshold){frameBudgetClock=0;return}
 frameBudgetClock+=frameSeconds;
 if(frameBudgetClock<(touch ? .65 : 4))return;
 frameBudgetClock=0;
 const ratio=renderer.getPixelRatio();
 if(ratio>.45)renderer.setPixelRatio(Math.max(.45,ratio*(touch ? .80 : .86)));
}
const miningLift=new MiningLift(crew,surfaceView.scene,sfx,clearInputs,toast);
let homeWasActive=false,surfaceWasRendered=false,multiplayer=null;
let recoveredLoss=null,pendingImpact=null;
function predictImpact(reason){
 if(shipLoss||pendingImpact)return;
 stellar.contact();
 // Freeze motion at contact. Start breakup on the next draw, even if the
 // server hasn't yet sent the damage report. Only it can authorize respawn.
 pendingImpact=reason;
}
let testRatio=1;
function performanceChange(key,paused){
 if(key==='resolution'){
  if(paused)testRatio=renderer.getPixelRatio();
  renderer.setPixelRatio(paused?scenePixelRatio():testRatio);
 }
 if(key==='shadows')globalShadows.set(globalShadow&&!paused,graphics,touch);
 if(key==='map'){
  if(paused)minimap.closeMenu();
  minimap.panel.style.visibility=paused?'hidden':'';
  minimap.openButton.disabled=paused;
  minimap.helpButton.disabled=paused;
 }
 if(key==='weather'&&paused)earthWeatherFX.canvas.hidden=true;
 if(key==='ore'&&paused)prospecting.layer.hidden=true;
 if(key==='audio')sfx.setActive(!paused&&lifecycle.diagnostics().active);
}
// Only mask render objects for this draw. Physics and synced poses keep their data.
function testDraw(draw,onSurface){
 if(!debugMenu?.perf?.off.size)return draw();
 const hidden=[];
 const hide=o=>{if(o?.visible){hidden.push(o);o.visible=false}};
 try{
  if(pausedTest('holes')){
   for(const b of bodies)if(b.blackHoleMaterial)hide(b.mesh);
   for(const item of surface.skyBodies||[])if(item.hole)hide(item.mesh);
  }
  if(onSurface){
   const drift=surfaceStream.drift;
   if(pausedTest('scenery')){
    for(const g of drift?.chunks.values()||[])for(const child of g.children)if(child.isInstancedMesh)hide(child);
    for(const g of surfaceStream.chunks.values())hide(g.userData.scenery);
   }
   if(pausedTest('water')){hide(drift?.water);hide(caves.lakes)}
   if(pausedTest('weather')){
    for(const cloud of surfaceView.atmoClouds||[])hide(cloud);
    for(const cloud of surfaceView.gasClouds||[])hide(cloud);
    for(const child of drift?.root.children||[])if(child.isInstancedMesh)hide(child);
    hide(earthWeatherFX.world.group);
   }
   if(pausedTest('cave')){hide(caves.group);hide(caves.rim)}
   if(pausedTest('ore'))hide(prospecting.group);
   if(pausedTest('lift'))hide(miningLift.view?.root);
  }
  return draw();
 }finally{for(const o of hidden)o.visible=true}
}
function render(){
 if(training?.active())training.tick();
 if(debugMenu?.perf?.off.size&&!debugMenu.perf.allowed())debugMenu.perf.reset(true);
 const activeFlight=started&&!accountLocked&&!homeExperiment?.active&&homeExperiment?.root?.hidden!==false;
 const net=stellar.update(activeFlight,multiplayer,!cloudAccounts||playerAccount?.guest||globalThis.__tzgGuest,!!shipLoss);
 const loss=net?.shipLoss;
 if(pendingImpact){
  const reason=pendingImpact;pendingImpact=null;
  if(activeFlight&&net&&!shipLoss)startShipLoss(reason,net,loss);
 }
 if(loss&&!shipLoss&&started&&!accountLocked&&!homeExperiment?.active&&!webglLost&&!document.hidden){
  if(loss.ready){
   if(recoveredLoss!==loss.id){recoverShip();recoveredLoss=loss.id}
   if(net.ackLoss!==loss.id||net.ackSocket!==net.socket){
    if(net.send({type:'respawn-ack',id:loss.id})){net.ackLoss=loss.id;net.ackSocket=net.socket}
   }
  }else if(recoveredLoss!==loss.id)startShipLoss(loss.reason,net,loss);
 }
 if(shipLoss){
  clock.getDelta();
  if(homeExperiment?.active||accountLocked||!started){shipLoss.close();return}
  if(document.hidden||webglLost)return;
  try{shipLoss.frame()}catch(error){shipLoss?.close();throw error}
  if(shipLoss&&!shipLoss.returning)return;
 }
 if(!surface.active&&surfaceStream.drift){surfaceStream.clear();surface.drift=null;selectBody(null)}
 if(!homeExperiment?.active&&surface.body!==terrainState.body)selectBody(surface.body)
 if(!homeExperiment?.active&&surface.active&&surface.body.solid&&!!surface.drift!==!!terrainState.field)surfaceView.build()
 if(surfaceStream.drift?.error&&!surfaceStream.drift.reported){surfaceStream.drift.reported=true;console.error(surfaceStream.drift.error);toast('Terrain failed to load. Please reload the game.')}

 if(!webglLost&&renderer.getContext?.()?.isContextLost?.())markContextLost();
 if(homeExperiment?.active){
 if(!homeWasActive){miningLift.hide();homeWasActive=true;clearInputs();sfx.weather(null,false);sfx.airflow(0);if(audio?.gain)audio.gain.gain.setTargetAtTime(0,audio.currentTime,.05)}
 if(!loginMusicVisible($('accountGate')))sfx.ambience(!document.hidden&&!accountLocked,'home');
 clock.getDelta();return;
}
 if(homeWasActive){homeWasActive=false;sfx.stopAmbience('home');resetFrameTiming();}footControls?.sync();tntIgnitePrompt?.update();crew.shiftLocked=crew.onFoot&&onFootCamera.locked;if(document.hidden||webglLost||window.__tzgFilePickerOpen){achievementTracking?.activityMode('paused');clock.getDelta();return}if(innerWidth!==lastViewportWidth||innerHeight!==lastViewportHeight)queueViewportResize();const elapsed=clock.getDelta();debugMenu?.perf?.sample(elapsed);if(elapsed>.25){if(!crew.onFoot)accumulator=0;frameBudgetClock=0}const frameSeconds=elapsed>.25&&flight.nav?.kind!=='warp'?0:Math.min(elapsed,.08);sampleRenderBudget(frameSeconds);const dt=frameSeconds;if(flight.nav?.kind==='warp')setWarpControls(true);const blocked=isBlocked();
 miningLift.update(paused?0:dt,multiplayer,blocked&&!$('liftPanel').open);
 if(proto?.transit){multiplayer?.update(dt,null,null);setWarpControls(true);achievementTracking?.activityMode('debug');debugMenu?.update(dt);proto.frame(dt,accountLocked||paused||webglLost||!!$('settingsDialog').open||layoutMode,tunnelRollInput());return;}if(started&&!paused&&!webglLost&&!$('settingsDialog').hasAttribute('open')){
  const env=surfaceView.environment;
  if(!surface.active||!hasGlobeMode(surface.body)||advanceLocalDay(surface,surfaceView.transition)){
   env.step(dt);
   if(multiplayer?.entered&&multiplayer.network.room&&env.running){
    const room=multiplayer.network.room;
    env.hour=(10+Math.max(0,Date.now()+multiplayer.network.serverOffset-room.created)*24/(env.dayMinutes*60000))%24;
   }
  }
 }const experimentalWarp=!!experimental?.runtime?.transit||experimental?.runtime?.returnFade!==undefined;
 if(experimentalWarp&&!experimentalWarpActive)closeGameMenus();
 experimentalWarpActive=experimentalWarp;
 if(experimental?.isolated){achievementTracking?.activityMode('debug');debugMenu?.update(dt);experimental.frame(dt,blocked||debugMenu?.typing()||webglLost);return}updateBeginnerExperience(dt);if(!loginMusicVisible($('accountGate')))sfx.ambience(started&&!paused&&!accountLocked&&!webglLost&&!layoutMode,ambienceFor(surface,flight));debugMenu?.update(dt);if(!surface.active||blocked)respawnStation.hide();const menuOpen=!!document.querySelector('#settingsDialog[open]'),simulationPaused=!stellar.ready||bodyTransition.loading||!!(surface.drift&&surface.active&&!surfaceStream.drift?.seated)||accountLocked||!started||paused||document.hidden||document.body.classList.contains('restartFading')||webglLost||menuOpen||layoutMode;achievementTracking?.activityMode(proto?.engaged?'debug':simulationPaused?'paused':explorer.enabled?'free':debugMenu?.active&&!debugMenu.root.hidden?'debug':'manual');textureCache.enabled=!menuOpen&&!webglLost;inputFrame();const shipEligible=!crew.onFoot&&!explorer.enabled&&!surface.active&&!flight.nav;if(!simulationPaused){flight.input.boost=shipEligible?shipBoost.step(dt,flight.input.z+flight.throttle>0,shipEligible):crew.onFoot||explorer.enabled?flight.input.boost:false;if(!shipEligible)shipBoost.step(dt,false,false);if(surface.active){shipBoost.selected=false;shipBoost.active=false;}boostSelected=shipBoost.selected;flight.boostWindow=shipBoost.active;}if(accountLocked||menuOpen||paused||document.hidden||document.body.classList.contains('restartFading')||webglLost){if(audio?.gain)audio.gain.gain.setTargetAtTime(0,audio.currentTime,.05);minimap.update(dt);sfx.weather(null,false);sfx.airflow(0);shipFlightFX.uniforms.entryHeat.value=0;if(!crew.onFoot)accumulator=0;return}textureClock+=dt;if(started&&(textureClock>1||lastTextureSystem!==flight.system)){lastTextureSystem=flight.system;textureCache.update(flight.pos,flight.system);textureClock=0}if(!simulationPaused){const countingDown=surface.phase==='countdown';
 if(countingDown){
  surface.step(Math.min(frameSeconds,surface.remaining));
  handleSurfaceEvent(surface.event);
 }
 accumulator+=dt;while(accumulator>=1/60){economy.tick(1/60);if(surface.active){if(crew.onFoot){
 if(!pausedTest('collision')||miningLift.riding)crew.step(1/60,flight.input);
 else{crew.previousPos.copy(crew.pos);crew.moving=false;crew.lastStride=0}
 }else if(surface.onGround)crew.look(-flight.input.yaw/60,-flight.input.pitch/60);if(!countingDown){surface.step(1/60,crew.onFoot?{}:flight.input);handleSurfaceEvent(surface.event)}}else{(explorer.enabled&&flight.nav?.kind!=='warp'?explorer.step(1/60):flight.step(1/60));handleEvent(flight.event);}if(pendingImpact){accumulator=0;break}routeStep(1/60);accumulator-=1/60}}else if(!crew.onFoot)accumulator=0;proto?.update(dt,simulationPaused);if(proto?.transit){proto.frame(0);return;}
 applySceneExposure(surface.active?1.2:explorer.exposure);
 if(!pausedTest('map'))minimap.update(dt);if(terrain.current)terrain.clear();const nav=flight.nav,warping=nav?.kind==='warp';setWarpControls(!!warping);document.body.classList.toggle('warping',warping);warpLines.visible=warping;
 if(lastSystem!==flight.system){lastSystem=flight.system;$('location').textContent='● '+flight.system.toUpperCase()+(flight.system===PROTO_SYSTEM?' / FREE FLIGHT':' SYSTEM / FREE FLIGHT');sunlight.color.set(flight.system==='Proxima'?0xffb9a4:0xffecd5)}
 if(surface.active){
  if(!surfaceWasRendered){
   for(const b of bodies)b.mesh.visible=false;
   asteroidBelts.update(flight,surface,camera,graphics,touch||compatibility,false);
  }
 }else{
  // Floating origin: CPU coordinates retain AU distances; every GPU object is relative to the ship.
  for(const b of bodies){b.mesh.visible=b.system===flight.system&&(b===target||b.type==='STAR'||flight.pos.distanceTo(b.pos)<Math.max(200000,b.r*500));b.mesh.position.copy(b.pos).sub(flight.pos);if(b.type==='STAR')positionRemoteStar(b,flight.pos,camera);if(b.mesh.visible){if(b.blackHoleMaterial&&!simulationPaused&&!pausedTest('holes'))updateBlackHole(b,performance.now()*.001);if(b.clouds&&!simulationPaused)b.clouds.rotation.y+=dt*.004;if((b.solid||/GAS GIANT|ICE GIANT/.test(b.type))&&!simulationPaused)b.mesh.rotation.y+=dt*.0007*explorer.timeScale}}
  const star=bodies.filter(b=>b.system===flight.system&&b.type==='STAR').sort((a,b)=>flight.pos.distanceTo(a.pos)-flight.pos.distanceTo(b.pos))[0];if(star){sunlight.position.copy(star.pos).sub(flight.pos).normalize().multiplyScalar(1000)}
  updateSky();const lighting=lightingProfile(flight.system,star);ambient.intensity=lighting.ambient;sunlight.color.set(lighting.tint);sunlight.intensity=lighting.intensity;
 }
 if(surfaceWasRendered!==surface.active&&touch&&Math.min(innerWidth,innerHeight)>=600){
  const ratio=scenePixelRatio();
  if(Math.abs(renderer.getPixelRatio()-ratio)>.01)renderer.setPixelRatio(ratio);
 }
 surfaceWasRendered=surface.active;
 ship.position.set(0,0,0);ship.quaternion.copy(flight.q);shipRig.model.rotation.x=0;shipRig.exhaust.rotation.x=0;ship.visible=!explorer.enabled;shipRig.flames.forEach(f=>f.visible=true);for(const f of shipRig.verticalFlames||[])f.visible=false;shipRig.gear.visible=flight.gear;
 if(stableCamera){if(shipCameras.mode==='planet-orbit'){const up=surface.active?V(0,1,0):nearbyPlanetUp(bodies.filter(b=>b.system===flight.system&&(b.solid||/GIANT/.test(b.type))),flight.pos,Infinity);cameraUp.copy(shipCameras.align(camQ,up,dt));stabilizeCameraHorizon(camQ,cameraUp,dt)}else{cameraUp.set(0,1,0);shipCameras.up.copy(cameraUp)}}if(!stableCamera||explorer.enabled)camQ.slerp(flight.q,blocked?1:1-Math.exp(-dt*9));camera.quaternion.copy(cockpit&&!explorer.enabled?flight.q:camQ);if(cockpit&&!explorer.enabled)cameraOffset.copy(shipRig.cockpitPosition).applyQuaternion(flight.q);else cameraOffset.set(0,explorer.enabled?0:3.4,explorer.enabled?0:stableCamera?orbitDistance:13.5).applyQuaternion(camQ);camera.position.copy(cameraOffset);if(stableCamera&&!explorer.enabled&&!surface.active&&!cockpit){shipCameraSubject(shipRig,cameraSubject);placeSubjectOrbit(camera,camQ,cameraSubject,orbitDistance,{up:cameraUp})}
 // Keep the chase camera above ground at touchdown.
 if(flight.landed&&!explorer.enabled){const normal=flight.pos.clone().sub(flight.landed.pos).normalize();const height=camera.position.dot(normal);if(height<.6)camera.position.addScaledVector(normal,.6-height)}
 const thrust=Math.abs(flight.input.z+flight.throttle),moving=!explorer.enabled&&flight.vel.length()>.001,engine=warping?1:moving?Math.max(.35,Math.min(1,flight.vel.length()/55)):0;shipRig.flames.forEach(f=>{f.visible=engine>0;f.scale.z=.05+engine*(warping?1:(flight.input.boost?2.3:1)*(1+Math.sin(performance.now()*.03)*.08));f.material.opacity=.2+engine*.5});shipRig.engines.forEach(e=>{e.visible=engine>0;e.material.opacity=.35+engine*.55});
 updateWarpHUD(flight);const tunnelStrength=warpTunnel.update(nav,flight,performance.now()*.001,graphics,touch||compatibility,milkyMap);if(warpTunnel.enclosed){const turn=warpTunnel.orientation.clone().multiply(camera.quaternion.clone().invert());flight.q.copy(warpTunnel.orientation);ship.quaternion.copy(flight.q);camQ.copy(flight.q);camera.position.applyQuaternion(turn);camera.quaternion.premultiply(turn);camera.updateMatrixWorld()}if(warping){
  nav.visualRoll=(nav.visualRoll||0)+tunnelRollInput()*(simulationPaused?0:dt)*2;
  warpShipMotion.update(nav.elapsed,nav.visualRoll,shipFlightFX.tips,shipTrails&&!cockpit);
  if(cockpit){camera.position.add(warpShipMotion.offset);camera.rotateZ(nav.visualRoll);}
 }else warpShipMotion.trails.visible=false;
 document.body.classList.toggle('inWarpTunnel',warpTunnel.enclosed);$('cameraBtn').disabled=$('flightCamera').disabled=warping;if($('shipCameraMode'))$('shipCameraMode').disabled=warping;warpLines.material.opacity=.6*(1-tunnelStrength);warpLines.visible=warping&&!warpTunnel.enclosed;warpGeo.setDrawRange(0,(touch||graphics==='Low'?80:graphics==='Medium'?140:240)*2);if(warping){const t=nav.progress||0;const fov=explorer.fov+Math.sin(t*Math.PI)*18;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}warpLines.quaternion.copy(flight.q);for(let i=0;i<warpSeeds.length;i++){const [a,r,z]=warpSeeds[i],zz=((z+performance.now()*.35)%450)-420,offset=i*6;warpPositions[offset]=Math.cos(a)*r;warpPositions[offset+1]=Math.sin(a)*r;warpPositions[offset+2]=zz;warpPositions[offset+3]=Math.cos(a)*r;warpPositions[offset+4]=Math.sin(a)*r;warpPositions[offset+5]=zz+18+engine*30}warpGeo.attributes.position.needsUpdate=true;flash.style.opacity=warpWhiteFade(nav);
 }else{$('warpOverlay').style.display='none';flash.style.opacity=Math.max(0,Number(flash.style.opacity||0)-dt/.35);if(!surface.active&&camera.fov!==explorer.fov){camera.fov=explorer.fov;camera.updateProjectionMatrix()}}
 landingGrid.visible=!!flight.landed&&!explorer.enabled;if(flight.landed){const b=flight.landed,normal=flight.pos.clone().sub(b.pos).normalize();landingGrid.position.copy(normal).multiplyScalar(-clearance+.02);landingGrid.quaternion.setFromUnitVectors(V(0,1,0),normal)}
 uiClock+=dt;saveClock+=dt;if(uiClock>.08){if(!pausedTest('hud'))updateHUD();uiClock=0}if(saveClock>15){save();saveClock=0}if(audio&&audio.state==='running'&&audio.gain){audio.gain.gain.setTargetAtTime(blocked||pausedTest('audio')||!sfx.enabled?0:(.006+engine*.025)*sfx.volume*sfx.mix.engine,audio.currentTime,.1);audio.osc.frequency.setTargetAtTime(42+engine*55+(flight.input.boost?30:0),audio.currentTime,.1)}if(orbitPaths)orbitPaths.position.copy(solarCenter).sub(flight.pos);if(surface.active)renderSurface(dt,simulationPaused);else{sfx.weather(null,false);prospecting.layer.hidden=true;forestry.label.hidden=true;building.label.hidden=true;building.preview.visible=false;building.shovel.visible=false;building.heldItem.group.visible=false;building.heldTorchLight.intensity=0;building.torchLights.forEach(l=>l.intensity=0);for(const b of building.blasts)b.group.visible=false;earthWeatherFX.canvas.hidden=true;earthWeatherFX.world.group.visible=false;$('earthWeather').hidden=true;if(ship.parent!==scene)scene.add(ship);stars.visible=false;starDetail.starClock.value=performance.now()*.001;stars.material.opacity=.78;if(sky)sky.visible=true;applyShipCamera(dt);proto?.draw(camera);if(sky)sky.position.copy(camera.position);stars.position.copy(camera.position);if(sky)sky.rotation.set(0,0,0);stars.rotation.set(0,0,0);camera.updateMatrixWorld();if(warpShipMotion.trails.visible)warpShipMotion.updateRibbon(camera);const shineAngle=starMotion.update(camera);for(const b of effectStars)if(b.mesh.visible)updateStarEffects(b.mesh,shineAngle);asteroidBelts.update(flight,surface,camera,graphics,touch||compatibility,explorer.labels&&labelFilters.asteroids);if(!pausedTest('hud'))updateObjectLabels();globalShadows.update(dt,surface,crew,camera,capsuleCharacter.group.visible);shipFlightFX.update(dt,performance.now()*.001,{flight,surface,crew,camera,quality:graphics,mobile:touch,enabled:shipTrails&&!explorer.enabled,paused:simulationPaused,warping});sfx.airflow(0);bodyTransition.setTerrainFade(0);effects.entryHeat=0;spaceNeon.update(performance.now()*.001,camera,!pausedTest('shadows')&&!warpTunnel.enclosed);multiplayer?.update(dt,pausedTest('peers')?null:scene,flight.pos,camera);warpTunnel.renderInterior(scene,[ship,warpLines],()=>{testDraw(()=>effects.render(scene,camera,graphics),false);bodyTransition.rendered(surface,surfaceView.transition,surfaceStream,textureCache);});glare.canvas.hidden=!compatibility||!!warpTunnel.enclosed;if(compatibility&&!warpTunnel.enclosed)glare.update(camera,bodies,flight,surface,[ship]);}
}
function setSpeedReadout(speed,unit){
 const el=hudNode('speed'),label=el.lastElementChild;
 if(!label||label.tagName!=='SMALL'||el.firstChild?.nodeType!==3){
  const small=document.createElement('small');
  small.textContent=unit;el.replaceChildren(speed+' ',small);
 }else{
  hudSet(el.firstChild,'nodeValue',speed+' ');
  hudSet(label,'textContent',unit);
 }
}
function updateHUD(){updateEconomyHUD();updateSurfaceControls();if(surface.active){updateSurfaceHUD();return}updateExplorerHUD();const n=flight.nav,d=target.system===flight.system?Math.max(0,flight.pos.distanceTo(target.pos)-target.r):Infinity;const range=Number.isFinite(d)?distanceText(d):destinationLightYears(target,flight.system,flight.pos).toFixed(2)+' Ly';hudSet(hudNode('range'),'textContent',range);const speed=flight.vel.length();setSpeedReadout((speed*100).toFixed(1),'km/s');hudSet(hudNode('speedBar').style,'width',clamp(speed/3.2,0,100)+'%');hudSet(hudNode('eta'),'textContent',n?.kind==='warp'?Math.max(0,Math.ceil(n.duration-n.elapsed))+' s':n?Math.ceil(flight.pos.distanceTo(n.end)/Math.max(speed,.1))+' s':'—');const near=flight.nearest(),alt=Math.max(0,flight.pos.distanceTo(near.pos)-near.r-clearance);hudSet(hudNode('altitude'),'textContent',distanceText(alt));hudSet(hudNode('nearest'),'textContent','ABOVE '+near.name.toUpperCase());writeUI(hudNode('modeText'),paused?'PAUSED':layoutMode?'MOVE HUD':n?.kind==='warp'?'WARP ACTIVE':n?'AUTOPILOT · '+n.mode.toUpperCase():flight.landed?'SURFACE PARKED':flight.assist?'FLIGHT ASSIST':'INERTIAL FLIGHT');writeUI(hudNode('gearStatus'),'LANDING GEAR '+(flight.gear?'DEPLOYED':'RETRACTED'));hudClass(hudNode('gearBtn'),'active',flight.gear);hudClass(hudNode('assistBtn'),'active',flight.assist);writeUI(hudNode('shipStatus'),flight.landed?'TOUCHDOWN':n?.kind==='warp'?'WARP DRIVE':'NOMINAL');hudSet(hudNode('heading'),'textContent',String(Math.round((T.MathUtils.radToDeg(new T.Euler().setFromQuaternion(flight.q,'YXZ').y)+360)%360)).padStart(3,'0'));hudSet(hudNode('navInfo').style,'display',n?'flex':'none');hudSet(hudNode('navText'),'textContent',n?(n.kind==='warp'?'Warp to ':'Guided '+n.mode+' · ')+n.b.name:'');

}
function open(id){if(proto?.transit||flight.nav?.kind==='warp'||experimentalWarpActive)return;homeExperiment?.closeMore();if(!$(id)?.open)sfx.play('uiOpen');if(id!=='inventoryDialog')clearInputs();if(id!=='inventoryDialog'&&$('inventoryDialog').open)closeDialog($('inventoryDialog'));if(id==='settingsDialog'){const radius=surfaceStream.radius??(graphicsPolicy(graphics).terrainRadius);$('terrainSize').value=radius;writeUI($('terrainSizeValue'),((2*radius+1)*96)+' m across');const env=surfaceView.environment;$('earthTime').value=env.hour;syncRangeFill($('earthTime'));$('earthTimeValue').textContent=env.sample().clock;$('earthCycle').checked=env.running;$('earthWeatherMode').value=env.weather;$('earthDayMinutes').value=env.dayMinutes;$('shipMaxSpeed').value=flight.maxSpeedC;$('shipMaxSpeedValue').textContent=flight.maxSpeedC+' c';}const dialog=$(id);if(!dialog.dataset.motionCancel){dialog.dataset.motionCancel='true';dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog(dialog)})}if(dialog.open){if(!menuVisible(dialog))menuMotion(dialog,true);return}try{if(id==='accountDialog'||id==='mapDialog'||id==='announcementInboxDialog'){if(dialog.show)dialog.show();else{dialog.setAttribute('open','');dialog.classList.add('fallbackDialog')}}else if(id==='inventoryDialog'&&dialog.show)dialog.show();else dialog.showModal()}catch{dialog.setAttribute('open','');dialog.classList.add('fallbackDialog');if(id!=='accountDialog'&&id!=='mapDialog'&&id!=='inventoryDialog'&&id!=='announcementInboxDialog')dialog.dataset.fallbackModal=''}if(id!=='mapDialog')menuMotion(dialog,true);if(id==='mapDialog')$('systemFilter').value=target.system;if(id==='mapDialog'){
 dialog.setAttribute('aria-busy','true');training?.tick(true)
 const opening=dialog.atlasOpening={}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(dialog.atlasOpening!==opening)return
  dialog.removeAttribute('aria-busy')
 }))
 showMenu($('selection'),'x');syncMapBrand();selected=target;tab=target.system;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));renderCatalog();selectInfo();drawAtlas();requestAnimationFrame(()=>requestAnimationFrame(drawAtlas));$('search').blur?.()}}
function closeDialog(d,complete=false){if(!d||d.id==='newUpdateDialog')return;if(!complete&&d.id!=='mapDialog'&&d.open){menuMotion(d,false,()=>closeDialog(d,true));return}if(d.open||d.hasAttribute('open'))sfx.play('uiClose');if(d.id==='inventoryDialog')writeUI($('inventoryBtn'),'Open Inventory');if(typeof d.close==='function')d.close();else d.removeAttribute('open');if(d.id==='mapDialog')syncMapBrand();delete d.dataset.fallbackModal;if(d.id!=='inventoryDialog')clearInputs()}
$('settingsShield').onclick=()=>closeDialog([...document.querySelectorAll('dialog[open][data-fallback-modal]:not([hidden])')].at(-1));
function toggleAssist(){flight.assist=!flight.assist;$('assistCheck').checked=flight.assist;toast(flight.assist?'Flight assist enabled':'Inertial flight enabled');save()}
function toggleGear(){if(surface.onGround)return toast('Landing gear supports the ship on the ground');flight.gear=!flight.gear;toast('Landing gear '+(flight.gear?'deployed':'retracted'))}
const restartFade=installRestartFade();
function restartWithFade(){restartFade(resetFlight)}
function resetFlight(){if(training?.active())return;if(proto?.transit)return;if(proto?.past){enterSurface(bodies.find(b=>b.name==='Proto Earth'),true);clearInputs();return;}if((surface.active&&surface.body.name!=='Earth')||(!surface.active&&(flight.system!=='Sol'||flight.pos.distanceTo(earth.pos)>earth.r+1000))){const paid=economy.payWarp(earth,flight.system,flight.pos);if(!paid.ok)return toast(paid.message)}explorer.cancelOrbit();surface.body=null;flight.cancel();enterSurface(earth,true);clearInputs();syncThrottle();save();toast('New flight · Earth launch pad')}
const brandHome=$('brand').parentElement,brandNext=$('brand').nextSibling;const syncMapBrand=()=>{if($('mapDialog').open||$('mapDialog').hasAttribute('open'))$('mapDialog').append($('brand'));else if($('brand').parentElement!==brandHome)brandHome.insertBefore($('brand'),brandNext?.parentElement===brandHome?brandNext:null)};
$('mapBtn').onclick=()=>{if($('mapDialog').open||$('mapDialog').hasAttribute('open'))closeDialog($('mapDialog'));else open('mapDialog')};$('missionBtn').onclick=()=>open('mapDialog');$('brand').onclick=()=>open('settingsDialog');$('accountBtn').onclick=()=>{if(playerAccount?.guest){playerAccount.guestAccess.open();return}if(menuVisible($('accountDialog'))){closeDialog($('accountDialog'));updateRotate();return}if(playerAccount?.ready)playerAccount.renderProfile();open('accountDialog');updateRotate()};$('helpBtn').onclick=()=>open('helpDialog');if(!$('helpBtn').querySelector('span')){const text=document.createElement('span');text.textContent='Help';$('helpBtn').append(text)}document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>closeDialog(b.closest('dialog')));document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{if(d.id==='mapDialog')syncMapBrand();if(d.id!=='inventoryDialog')clearInputs();$('settingsShield').hidden=true;clock.getDelta();updateRotate()}));$('approachBtn').onclick=()=>navigate('approach');$('landBtn').onclick=()=>navigate('land');$('warpBtn').onclick=()=>navigate('warp');$('cancelWarp').onclick=$('cancelNav').onclick=stop;$('brakeBtn').onclick=()=>{stop();toast('Brake engaged · velocity zero')};$('gearBtn').onclick=toggleGear;$('alignBtn').onclick=()=>{if(surface.active)return toast('Align is available in space');if(target.system!==flight.system)return toast('Warp to the selected system first');flight.align(target);toast('Aligned with '+target.name)};$('assistBtn').onclick=toggleAssist;$('cameraBtn').onclick=()=>{if(crew.onFoot){onFootCamera.distance=onFootCamera.firstPerson?6:0;return}const i=SHIP_CAMERA_MODES.indexOf(shipCameras.mode);selectShipCamera(SHIP_CAMERA_MODES[(i+1)%SHIP_CAMERA_MODES.length])};$('pauseBtn').onclick=()=>{paused=!paused;clearInputs();$('pauseBtn').textContent=paused?'▶':'Ⅱ'};$('throttle').oninput=e=>{if(flight.nav)flight.cancel();flight.throttle=+e.target.value/100;syncThrottle()};$('sensitivity').oninput=e=>{flight.sensitivity=clamp(+e.target.value,.3,6);$('sensitivityValue').textContent=flight.sensitivity.toFixed(1)+'×';save()};$('shipRotationSpeed').oninput=e=>{flight.rotationSpeed=rotationSpeed(e.target.value);$('shipRotationSpeedValue').textContent=flight.rotationSpeed.toFixed(2)+'×';save()};$('assistCheck').onchange=e=>flight.assist=e.target.checked;$('quality').onchange=e=>{graphics=e.target.value;applyGraphics();save()};$('saveBtn').onclick=()=>save(false);$('resetBtn').onclick=()=>{resetFlight();$('settingsDialog').close()};
async function landscape(){let fullscreen=false,locked=false;try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();fullscreen=true}catch{}try{if(screen.orientation?.lock){await screen.orientation.lock('landscape');locked=true}}catch{}updateRotate();if(!locked&&innerHeight>innerWidth)toast('Turn your phone sideways. This browser cannot lock orientation.');return {fullscreen,locked}}
function updateRotate(){window.__tzgLandscape?.refresh();$('rotatePrompt').classList.remove('visible');if(window.__tzgLandscape&&!window.__tzgLandscape.isLandscape())clearInputs();clampLayouts()}
$('rotateBtn').onclick=$('landscapeBtn').onclick=()=>landscape();$('fullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await landscape()}catch{toast('Fullscreen is unavailable')}};async function openEntryHome({strict=false}={}){
 if(accountLocked||(cloudAccounts&&!playerAccount?.ready&&!playerAccount?.guest)){playerAccount?.show();return}
 if(!homeExperiment||homeExperiment.active||homeExperiment.busy||homeExperiment.leaving){if(strict)throw Error('Home Page is not ready. Please try again.');return}
 if(touch)void landscape();
 started=false;paused=false;
 document.body.classList.add('gameplayReady');
 if(document.body.classList.contains('authenticatedBoot')){
  $('boot').classList.remove('hidden');$('bootStatus').textContent='Loading Home Page…';
  $('sourceProgress').style.width='97%';$('sourcePercent').textContent='Preparing · 97%';
 }
 window.dispatchEvent(new window.Event('tzg-home-loading'));
 try{
  await homeExperiment.open({animate:false});
  if(strict&&(!homeExperiment.active||homeExperiment.root.hidden))throw Error('Could not load Home Page. Please try again.');
  if(homeExperiment.active){
   $('sourceProgress').style.width='100%';$('sourcePercent').textContent='Ready · 100%';
   if($('sourceProgress').animate)await new Promise(resolve=>setTimeout(resolve,200));
   if(homeExperiment.active)$('boot').classList.add('hidden');
   showTerrainWelcome(playerAccount,homeExperiment)
  }
  updateRotate();
 }catch(error){
  if(strict)throw error;
  $('boot').classList.remove('hidden');$('bootStatus').textContent='Could not load Home Page.';$('sourceDetail').textContent=error?.message||'Reload to retry.';
  const retry=$('launchBtn');retry.disabled=false;retry.textContent='RETRY';retry.dataset.retry='true';retry.onclick=()=>location.reload();
 }finally{
  window.dispatchEvent(new window.Event('tzg-home-ready'));
 }
}
$('launchBtn').onclick=()=>openEntryHome();
// Do not rely on a previous accountLocked edge or a disabled launch button.
async function returnGuestToHome(){
 const until=Date.now()+6000;
 while(homeExperiment&&(homeExperiment.busy||homeExperiment.leaving)&&Date.now()<until)await new Promise(resolve=>setTimeout(resolve,50));
 if(!homeExperiment||homeExperiment.busy||homeExperiment.leaving)throw Error('Home Page is not ready. Please try again.');
 if(homeExperiment.active){document.body.classList.add('gameplayReady');homeExperiment.root.hidden=false;homeExperiment.refresh();homeExperiment.root.classList.add('homeChromeVisible');return}
 await openEntryHome({strict:true});
 if(!homeExperiment.active||homeExperiment.root.hidden)throw Error('Could not load Home Page. Please try again.');
}
function enterGameplayFromHome(){
 paused=false;clock.getDelta();clearInputs();
 if(started)return;
 started=true;window.dispatchEvent(new window.Event('tzg-play'));
 if(!surface.active)toast('Welcome aboard · open Universe to explore');
}
$('startBtn').onclick=()=>{$('helpDialog').close();if(touch)landscape()};
addEventListener('keydown',e=>{if(homeExperiment?.active)return;const code=keyboardCode(e);if(e.target.closest?.('#announcementInboxDialog')||e.target.closest?.('#announcementInboxBtn')&&['Space','Enter'].includes(code))return;if((proto?.transit||flight.nav?.kind==='warp')&&code!=='KeyX'){if(!e.target.matches('input,select,textarea')&&(code==='KeyQ'||code==='KeyE')){e.preventDefault();pressKeyboardKey(keys,e,keyboardFocused)}return}if(e.target.closest?.('#planetMapMenu,#minimapOpen,#minimapHelp')&&['Space','Enter','Escape','Tab'].includes(code))return;if(e.target.closest?.('.emojiPicker,.gameSelectionDialog,.voicePlayer,.voiceRecordHold,.imageViewer,.viewableImage')||debugMenu?.owns(e.target)||$('avatarCropPanel')?.contains(e.target)||$('photoLibrary')?.contains(e.target)||$('chatPhotoLibrary')?.contains(e.target)||$('friendsPhotoLibrary')?.contains(e.target)||$('friendsPanel')?.contains(e.target)||$('chatPlayerProfile')?.contains(e.target)||$('messageEditor')?.contains(e.target)||$('messagePhotoLibrary')?.contains(e.target))return;if(code==='Tab'&&started&&!e.target.matches('input,select,textarea')){e.preventDefault();if(!e.repeat){if(menuVisible($('settingsDialog')))closeDialog($('settingsDialog'));else open('settingsDialog')}return}if(e.target.matches('input,select,textarea')||document.querySelector('dialog[open]:not(#accountDialog):not(#mapDialog):not(#dailyRewards):not(#achievementsMenu)')||!started)return;if(['Space','ControlLeft','KeyM','KeyB','KeyP','KeyX'].includes(code)||!crew.onFoot&&!explorer.enabled&&['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))e.preventDefault();if(!pressKeyboardKey(keys,e,keyboardFocused))return;if((code==='ShiftLeft'||code==='ShiftRight')&&!e.repeat&&onFootCamera.enabled&&(crew.onFoot||experimental?.runtime?.physics.onFoot)){e.preventDefault();footControls?.toggle();return}if(experimental?.isolated){experimental.key(code,e.repeat);return}if(e.repeat)return;if(code==='KeyX')sfx.play('stop');if(code==='Escape'){open('settingsDialog');return}if(code==='KeyP'){navigate('warp');return}if(code==='KeyB'){if(!crew.onFoot&&!explorer.enabled)$('boostBtn').click();return}if((code==='ShiftLeft'||code==='ShiftRight')&&!crew.onFoot&&!explorer.enabled&&!surface.active&&!shipBoost.selected){shipBoost.toggle();boostSelected=shipBoost.selected;}if(code==='KeyI'){openInventory();return}if(/^Digit[1-7]$/.test(code)){const i=Number(code.slice(-1))-1;equipItem(inventoryUI.slots[i]?.key);return}if(code==='KeyR'&&crew.onFoot){mineMineral();return}if(code==='KeyE'&&crew.onFoot){if(respawnStation.activate())return;if(building.interact(camera))return;if(building.near())building.showCraft();else openTrade();return}if(code==='KeyF')toggleCrew();if(code==='KeyL')launchSurface();if(code==='KeyM')open('mapDialog');if(code==='KeyV')toggleAssist();if(code==='KeyG'){if(explorer.enabled)navigate('warp');else toggleGear()}if(code==='KeyO')startOrbit();if(code==='KeyH')toggleClean();if(code==='F3'){e.preventDefault();open('mapDialog');$('search').focus()}if(code==='F1'){e.preventDefault();open('helpDialog')}if(['Equal','NumpadAdd'].includes(code)){explorer.changeSpeed(.3);syncExplorer()}if(['Minus','NumpadSubtract'].includes(code)){explorer.changeSpeed(-.3);syncExplorer()}if(code==='KeyC')$('cameraBtn').click();if(code==='KeyJ')navigate('warp');if(code==='KeyT')setTarget(flight.nearest());},true);addEventListener('keyup',e=>releaseKeyboardKey(keys,e),true);document.addEventListener('keyup',e=>releaseKeyboardKey(keys,e),true);;
const resetHeldControls=[];
let drag=null;const canvas=$('space');canvas.style.touchAction='none';footControls=installOnFootControls({canvas,camera:onFootCamera,active:()=>experimental?.isolated?!!experimental.runtime?.physics.onFoot&&!experimental.runtime.transit:crew.onFoot,look:(dx,dy)=>experimental?.runtime?.physics.onFoot?experimental.runtime.look(dx,dy):crew.look(dx,dy),blocked:isBlocked,sensitivity:()=>flight.sensitivity,mobile:touch,onTap:e=>{if(experimental?.isolated)return;const x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2;tapResource(x,y);}});tntIgnitePrompt=installTNTIgnitePrompt({economy,surface,crew,blocked:()=>isBlocked()||!!experimental?.isolated,onIgnite:()=>{building.onIgnite?.();building.sync()},notify:toast});function cancelContextInput(){const pointer=drag?.id;drag=null;clearInputs();if(pointer!==undefined&&canvas.hasPointerCapture?.(pointer)){try{canvas.releasePointerCapture(pointer)}catch{}}}document.addEventListener('contextmenu',e=>{if(e.target?.closest?.('button,.stick')){e.preventDefault();return}if(e.target===canvas&&(stableCamera||cockpit||crew.onFoot)){e.preventDefault();return}cancelContextInput();if(started&&!e.target?.closest?.('input,textarea,a'))e.preventDefault()},true);canvas.onpointerdown=e=>{if(e.button>0&&!(e.button===2&&(stableCamera||cockpit))){cancelContextInput();return}if(isBlocked()||drag)return;closeHudPanels();if(homeExperiment)homeExperiment.closeMore();else $('utilityMenu').hidden=true;if(explorer.orbit)explorer.cancelOrbit();drag={button:e.button||0,id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!drag||e.pointerId!==drag.id||(flight.nav&&!stableCamera&&!cockpit)||isBlocked())return;if(shipCameras.mode==='flyby'&&!crew.onFoot&&!explorer.enabled){drag.x=e.clientX;drag.y=e.clientY;return}else if(stableCamera&&!crew.onFoot&&!explorer.enabled){rotateSubjectOrbit(camQ,e.clientX-drag.x,e.clientY-drag.y,flight.sensitivity,cameraUp)}else if(crew.onFoot){drag.x=e.clientX;drag.y=e.clientY;return}else if(cockpit&&!explorer.enabled){cockpitLook.look(e.clientX-drag.x,e.clientY-drag.y,flight.sensitivity)}else if(surface.active&&surface.onGround){crew.look((e.clientX-drag.x)*.002*flight.sensitivity,(e.clientY-drag.y)*.002*flight.sensitivity)}else flight.q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-(e.clientY-drag.y)*.002*flight.sensitivity,-(e.clientX-drag.x)*.002*flight.sensitivity,0,'YXZ'))).normalize();drag.x=e.clientX;drag.y=e.clientY};canvas.onpointerup=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.button===2){drag=null;return;}if(crew.onFoot&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6){const x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2;tapResource(x,y);}if(!surface.active&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);const hit=pickSpaceBody(ray.ray,flight.active,flight.pos);if(hit)setTarget(hit)}drag=null};canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;document.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId&&e.target!==canvas)drag=null},true);
function stick(id,out){const el=$(id);let idHeld=null;el.onpointerdown=e=>{if(layoutMode||isBlocked()||e.button>0)return;if(idHeld!==null)return;idHeld=e.pointerId;el.setPointerCapture(idHeld);update(e)};function update(e){if(e.pointerId!==idHeld||layoutMode)return;const r=el.getBoundingClientRect(),radius=r.width*.35,x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius,l=Math.max(1,Math.hypot(x,y));out.x=x/l;out.y=y/l;el.firstElementChild.style.transform=`translate(${out.x*radius*.75}px,${out.y*radius*.75}px)`}function release(e){if(e&&e.pointerId!==idHeld)return;if(e&&mobileInput.keepCapture(el,e))return;idHeld=null;out.x=out.y=0;el.firstElementChild.style.transform='none'}el.onpointermove=update;el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;document.addEventListener('pointerup',release,true);document.addEventListener('pointercancel',release,true);resetHeldControls.push(()=>release())}stick('moveStick',move);
function held(id,fn,{allowTemporal=false}={}){const el=$(id);let heldId=null;el.onpointerdown=e=>{if(layoutMode||isBlocked({allowTemporal})||heldId!==null||e.button>0)return;heldId=e.pointerId;el.setPointerCapture(heldId);fn(true)};const release=e=>{if(e.pointerId===heldId&&!mobileInput.keepCapture(el,e)){heldId=null;fn(false)}};el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;document.addEventListener('pointerup',release,true);document.addEventListener('pointercancel',release,true);resetHeldControls.push(()=>{heldId=null;fn(false)})}$('boostBtn').onclick=()=>{if(surface.active){toast('Boost unavailable inside bodies');return}if(!shipBoost.toggle())toast('Boost cooling down · '+Math.ceil(shipBoost.cooldown)+'s');boostSelected=shipBoost.selected;updateSurfaceControls()};held('upBtn',v=>vertical=v?1:0);held('downBtn',v=>vertical=v?-1:0);held('walkJump',v=>vertical=v?1:0);held('walkDive',v=>vertical=v?-1:0);held('walkRun',v=>boostTouch=v);
let audio=null;$('audioCheck').onchange=async e=>{try{if(e.target.checked){audio??=new(window.AudioContext||window.webkitAudioContext)();await audio.resume();if(!audio.osc){audio.osc=audio.createOscillator();audio.gain=audio.createGain();audio.osc.type='triangle';audio.osc.frequency.value=45;audio.gain.gain.value=.01;audio.osc.connect(audio.gain).connect(audio.destination);audio.osc.start();sfx.attachEngineAudio(audio)}}else await audio?.suspend()}catch{toast('Audio is unavailable in this browser');e.target.checked=false}};
// Every information panel can be moved and hidden independently.
let layouts={},hiddenPanels={};try{layouts=JSON.parse(localStorage.getItem('cosmic-layout-v3'))||{};hiddenPanels=JSON.parse(localStorage.getItem('cosmic-hidden-v3'))||{}}catch{}
const draggable=['targetPanel','missionPanel','flightMode','moveStick','shipPanel','shipStatusPanel'];
function storeLayout(){try{localStorage.setItem('cosmic-layout-v3',JSON.stringify(layouts));localStorage.setItem('cosmic-hidden-v3',JSON.stringify(hiddenPanels))}catch{}}
function place(id,x,y){const el=$(id),r=el.getBoundingClientRect(),p=clampPanel(x,y,r.width,r.height,innerWidth,innerHeight);el.style.position='fixed';el.style.width=p.width+'px';el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.right='auto';el.style.bottom='auto';return p}
function clampLayouts(){for(const id of draggable){const l=layouts[id];if(l&&!$(id).hidden)place(id,l.x*innerWidth,l.y*innerHeight)}}
function setVisible(id,visible){if(visible)closeHudPanels();$(id).classList.toggle('hudOpen',visible);hiddenPanels[id]=!visible;$(id).hidden=!visible;document.querySelectorAll('[data-panel="'+id+'"]').forEach(c=>c.checked=visible);storeLayout();clampLayouts()}
for(const id of draggable){const el=$(id),handle=el.querySelector('.dragHandle')||el;let grab=null;handle.addEventListener('pointerdown',e=>{if(e.target.closest('button,input'))return;if(!layoutMode&&!handle.classList.contains('dragHandle'))return;if(el.getBoundingClientRect().width===0)return;e.preventDefault();e.stopImmediatePropagation();const r=el.getBoundingClientRect();grab={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};handle.setPointerCapture(e.pointerId);el.classList.add('dragging')},true);handle.addEventListener('pointermove',e=>{if(!grab||e.pointerId!==grab.id)return;e.preventDefault();e.stopImmediatePropagation();const p=place(id,e.clientX-grab.dx,e.clientY-grab.dy);layouts[id]={x:p.x/innerWidth,y:p.y/innerHeight}},true);function release(e){if(!grab||e.pointerId!==grab.id)return;grab=null;el.classList.remove('dragging');storeLayout()}handle.addEventListener('pointerup',release,true);handle.addEventListener('pointercancel',release,true);handle.addEventListener('lostpointercapture',release,true)}
const options=$('hudOptions');$('quickHud').append(options.cloneNode(true));$('quickHud').firstElementChild.removeAttribute('id');document.querySelectorAll('[data-panel]').forEach(c=>{c.checked=!hiddenPanels[c.dataset.panel];c.onchange=()=>setVisible(c.dataset.panel,c.checked)});document.querySelectorAll('[data-hide]').forEach(b=>b.onclick=()=>{setVisible(b.dataset.hide,false);toast('Panel hidden · restore with ▤ HUD')});for(const [id,hidden]of Object.entries(hiddenPanels))if(draggable.includes(id))$(id).hidden=hidden;
function restoreHUD(){for(const id of ['shipPanel','shipStatusPanel','targetPanel','missionPanel','flightMode']){hiddenPanels[id]=false;$(id).hidden=false;document.querySelectorAll('[data-panel="'+id+'"]').forEach(c=>c.checked=true)}closeHudPanels();storeLayout();toast('HUD restored · open details from the edge dock')}
$('hudBtn').onclick=()=>open('hudDialog');$('showHudBtn').onclick=$('restoreHudBtn').onclick=restoreHUD;
$('layoutBtn').onclick=()=>{layoutMode=!layoutMode;clearInputs();document.body.classList.toggle('layoutMode',layoutMode);$('layoutBtn').classList.toggle('active',layoutMode);toast(layoutMode?'Drag dotted headers or outlined controls. Tap ⠿ when done.':'HUD positions saved');storeLayout()};$('editHudBtn').onclick=()=>{closeDialog($('hudDialog'));if(!layoutMode)$('layoutBtn').click()};$('resetLayoutBtn').onclick=()=>{layouts={};for(const id of draggable)$(id).removeAttribute('style');restoreHUD();storeLayout();toast('HUD layout and visibility reset')};

let tab=target.system,selected=target;window.addEventListener('tzg-discovery-updated',()=>{renderCatalog.signature='';if($('mapDialog').open)renderCatalog()});
let debugWarpPicker=null,debugMapRestore=null;const mapWarpHint=document.createElement('p');mapWarpHint.id='mapWarpHint';mapWarpHint.textContent='Select one body for warp';mapWarpHint.hidden=true;$('search').after(mapWarpHint);function clearDebugWarpPicker(cancel=true){const picker=debugWarpPicker;debugWarpPicker=null;mapWarpHint.hidden=true;$('selectTarget').textContent='Set Target';$('addStop').hidden=false;systemAtlas.debugMode=false;systemAtlas.system='';if(debugMapRestore){tab=debugMapRestore.tab;selected=debugMapRestore.selected;$('search').value=debugMapRestore.search;$('systemFilter').value=tab;renderCatalog.signature='';debugMapRestore=null}if(cancel)picker?.cancel();}addEventListener('tzg-debug-pick-warp',e=>{if(!debugMenu?.active)return;debugMapRestore={tab,selected,search:$('search').value};debugWarpPicker=e.detail;mapWarpHint.hidden=false;$('addStop').hidden=true;$('search').value='';tab='All';systemAtlas.debugMode=true;systemAtlas.system='';open('mapDialog');renderCatalog();drawAtlas()});$('mapDialog').addEventListener('close',()=>clearDebugWarpPicker());
function filtered(){const q=$('search').value.trim().toLowerCase();const kind=$('objectFilter').value||'all';return bodies.filter(b=>(debugWarpPicker?!!b.pos&&!b.expired:(proto?.past?b.proto&&!b.hideLabel:!b.hiddenSystem))&&(tab==='All'||!!q||b.system===tab)&&(b.name.toLowerCase().includes(q)||b.aliases?.some(a=>a.toLowerCase().includes(q)))&&(!!q||kind==='all'||(kind==='PLANET'&&['TERRESTRIAL PLANET','GAS GIANT','ICE GIANT','DWARF PLANET','EXOPLANET','SIMULATED PLANET','DWARF PLANET CANDIDATE','EXOPLANET CANDIDATE'].includes(b.type))||(kind==='ASTEROID'&&['ASTEROID','KUIPER BELT OBJECT','OORT CLOUD OBJECT'].includes(b.type))||b.type===kind)).sort((a,b)=>$('catalogSort').value==='name'?a.name.localeCompare(b.name):(a.system===flight.system?flight.pos.distanceTo(a.pos):Infinity)-(b.system===flight.system?flight.pos.distanceTo(b.pos):Infinity))}function selectInfo(){$('selectTarget').textContent=debugWarpPicker?'Set Warp':'Set Target';const locked=debugWarpPicker?false:proto?.past?selected.system!==PROTO_SYSTEM:!systemUnlocked(selected.system,unlockedSystems);for(const id of ['selectTarget','addStop']){setSystemLock($(id),locked);$(id).setAttribute('aria-label',(id==='selectTarget'?(debugWarpPicker?'Set Warp':'Set Target'):'Add Route')+(locked?' · Unlock '+systemLabel(selected.system):''));$(id).title=locked?'Unlock '+systemLabel(selected.system)+' to travel':''}for(const option of $('systemFilter').options)option.textContent=systemLabel(option.value);$('selection').querySelector('h2').textContent=selected.name;$('atlasFocus').textContent='Focus';$('mapBodyType').textContent=selected.type.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());$('mapSelectedTemperature').textContent=selected.name==='Earth'?'15°C':Number.isFinite(selected.temperature)?selected.temperature+'°C':'—';$('mapSelectedType').textContent=selected.type;$('mapSelectedSystem').textContent=selected.system===PROTO_SYSTEM?PROTO_SYSTEM:selected.system===flight.system?'Local System':selected.system;$('mapSelectedDistance').textContent=selected.system===flight.system?distanceText(Math.max(0,flight.pos.distanceTo(selected.pos)-selected.r)):destinationLightYears(selected,flight.system,flight.pos).toFixed(2)+' Ly';$('mapSelectedRadius').textContent=((selected.physicalRadius??selected.r)*100).toLocaleString(undefined,{maximumFractionDigits:1})+' km';$('mapSelectedGravity').textContent=selected.solid?(mapGravity(selected)/9.81).toFixed(2)+' g':'—';const distance=selected.system===flight.system?distanceText(flight.pos.distanceTo(selected.pos)-selected.r):destinationLightYears(selected,flight.system,flight.pos).toFixed(2)+' Ly';$('selection').querySelector('p').textContent=selected.desc||selected.name}
function select(b){training?.event('select',b);if(!menuVisible($('selection')))showMenu($('selection'),'x');selected=b;if(tab!==b.system){tab=b.system;$('systemFilter').value=tab;systemAtlas.setSystem(tab)}selectInfo();renderCatalog();drawAtlas();systemAtlas.focus(b)}function renderCatalog(){const rows=filtered(),signature=rows.map(b=>b.id).join('|')+'|'+JSON.stringify(globalThis.tzgPlayerProgress?.worlds||[]);if(renderCatalog.signature===signature){[...$('catalog').children].forEach((button,i)=>button.className=rows[i]===selected?'active':'');return}renderCatalog.signature=signature;systemAtlas.thumbnails.clear();$('catalog').replaceChildren();for(const b of rows){const btn=document.createElement('button');btn.dataset.system=b.system;btn.dataset.world=b.id;btn.className=b===selected?'active':'';const orb=document.createElement('canvas');orb.className='orb';orb.setAttribute('aria-hidden','true');systemAtlas.thumbnail(b,orb);const text=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small');title.textContent=b.name+((playerAccount?.rewards?.discoveries.has(b.id)||globalThis.tzgPlayerProgress?.worlds?.includes(b.id))?' · Discovered':'');sub.textContent=(b.fictional?'SIMULATED · ':'')+b.type;text.append(title,sub);btn.append(orb,text);btn.onclick=()=>select(b);$('catalog').append(btn)}}$('systemFilter').onchange=e=>{tab=e.target.value;$('search').value='';selected=bodies.find(b=>b.system===tab)||selected;selectInfo();renderCatalog();drawAtlas()};$('search').addEventListener('focus',()=>{$('mapDialog').classList.remove('mapSearching')});$('search').addEventListener('blur',()=>setTimeout(()=>{$('mapDialog').classList.remove('mapSearching')},150));$('search').oninput=()=>{$('mapDialog').classList.toggle('mapSearching',$('search').value.trim().length>0);renderCatalog();drawAtlas()};document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{tab=btn.dataset.tab;$('systemFilter').value=tab;$('search').value='';document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===btn));renderCatalog();drawAtlas()});$('selectTarget').onclick=()=>{if(debugWarpPicker){const picker=debugWarpPicker,body=selected;clearDebugWarpPicker(false);picker.choose(body);$('mapDialog').close();return}if(requireSystemUnlock(selected.system))return;setTarget(selected);$('mapDialog').close()};
for(const option of [...$('systemFilter').options])if(option.value==='All')option.remove();for(const name of [...new Set(bodies.map(b=>b.system))])if(![...$('systemFilter').options].some(o=>o.value===name)){const option=document.createElement('option');option.value=name;option.textContent=name==='All'?'All systems':name;$('systemFilter').append(option)}
for(const system of ['Sol',...SYSTEM_ORDER]){const option=[...$('systemFilter').options].find(o=>o.value===system);if(option)$('systemFilter').append(option)}
installUITheme();
const systemAtlas=new SystemAtlas($('atlasCanvas'),bodies,b=>select(b));for(const [id,label,property]of [['atlasOrbits','Orbits','hideOrbits'],['atlasLabels','Labels','hideLabels']]){const button=document.createElement('button');button.id=id;button.textContent=label;button.setAttribute('aria-pressed','true');button.onclick=()=>{systemAtlas[property]=!systemAtlas[property];if(systemAtlas.gpu)systemAtlas.gpu[property]=systemAtlas[property];button.setAttribute('aria-pressed',String(!systemAtlas[property]));drawAtlas()};$('atlasToolbar').insertBefore(button,$('atlasPan'))}const infoHead=document.createElement('div');infoHead.className='mapInfoHead';const infoTitle=document.createElement('strong');infoTitle.textContent='Current Body Info';const infoClose=document.createElement('button');infoClose.id='mapInfoClose';infoClose.type='button';infoClose.textContent='✕';infoClose.setAttribute('aria-label','Close body information');infoClose.onclick=()=>{hideMenu($('selection'),'x');systemAtlas.requestDraw()};infoHead.append(infoTitle,infoClose);$('selection').prepend(infoHead);const bodyHeading=$('selection').querySelector('h2');bodyHeading.tabIndex=0;bodyHeading.setAttribute('role','button');bodyHeading.title='Focus selected body';bodyHeading.onclick=()=>systemAtlas.focus(selected);bodyHeading.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();systemAtlas.focus(selected)}};const zoomControls=document.createElement('div');zoomControls.id='atlasZoomControls';zoomControls.hidden=true;$('atlasZoomOut').hidden=true;$('atlasZoomIn').hidden=true;zoomControls.append($('atlasZoomOut'),$('atlasZoomIn'));$('atlasCanvas').parentElement.append(zoomControls);$('selection').append($('atlasToolbar'));
function drawAtlas(){systemAtlas.debugMode=!!debugWarpPicker;systemAtlas.protoMode=!debugWarpPicker&&!!proto?.past;selectInfo();systemAtlas.thumbnail(selected,$('mapSelectedPreview'));systemAtlas.setSystem(tab);systemAtlas.selected=selected;systemAtlas.requestDraw()}
let resizeQueued=false,lastViewportWidth=innerWidth,lastViewportHeight=innerHeight;function resizeViewport(){resizeQueued=false;if(window.__tzgFilePickerOpen||document.hidden||webglLost)return;const width=innerWidth,height=innerHeight;if(width>0&&height>0){lastViewportWidth=width;lastViewportHeight=height;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);applyGraphics();if($('mapDialog').open)drawAtlas()}updateRotate()}
function queueViewportResize(){if(resizeQueued||window.__tzgFilePickerOpen)return;resizeQueued=true;requestAnimationFrame(resizeViewport)}
addEventListener('resize',queueViewportResize);
window.visualViewport?.addEventListener('resize',queueViewportResize);
document.addEventListener('fullscreenchange',queueViewportResize);
addEventListener('tzg-menu-resize',()=>{if($('mapDialog').open&&!webglLost)drawAtlas()});
addEventListener('tzg-file-picker',()=>{clearInputs();updateRotate();if(!window.__tzgFilePickerOpen)resetFrameTiming()});
screen.orientation?.addEventListener('change',()=>{updateRotate();queueViewportResize();setTimeout(queueViewportResize,180)});

const graphicsRecovery=document.createElement('div');
graphicsRecovery.id='graphicsRecovery';graphicsRecovery.hidden=true;
const recoveryMessage=document.createElement('span');
recoveryMessage.setAttribute('role','status');recoveryMessage.textContent='Graphics are paused. Reload if the scene does not return.';
const recoveryReload=document.createElement('button');
recoveryReload.type='button';recoveryReload.textContent='Reload game';recoveryReload.onclick=()=>{save();location.reload()};
graphicsRecovery.append(recoveryMessage,recoveryReload);document.body.append(graphicsRecovery);
let recoveryNoticeTimer;
function updateGraphicsRecovery(){
 clearTimeout(recoveryNoticeTimer);
 graphicsRecovery.hidden=true;
 if(webglLost&&!document.hidden){
  recoveryNoticeTimer=setTimeout(()=>{graphicsRecovery.hidden=!webglLost||document.hidden},12000);
  recoveryNoticeTimer?.unref?.();
 }
}
function resetFrameTiming(){
 clock.getDelta();if(!crew.onFoot)accumulator=0;fpsAverage=60;frameBudgetClock=0;
 queueViewportResize();
}
function resetLifecycleInput(focused){
 keyboardFocused=focused&&!webglLost;
 mobileInput.reset();
 footControls?.clear();
 resetTouchButtons?.();
 for(const reset of resetHeldControls)reset();
 cancelContextInput();
 pinchPointers.clear();pinching=false;
}
function markContextLost(){
 webglLost=true;
 lifecycle.record('graphics paused', 'game renderer');
 resetLifecycleInput(!document.hidden);
 updateGraphicsRecovery();
}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();markContextLost()});
canvas.addEventListener('webglcontextrestored',()=>{
 webglLost=false;
 resetLifecycleInput(lifecycle.active());
 effects.restoreContext();
 if(!document.hidden)applyGraphics();
 resetFrameTiming();
 updateGraphicsRecovery();
});
const lifecycle=gameLifecycle();
lifecycle.subscribe(active=>{
 resetLifecycleInput(active);
 sfx.setActive(active&&!pausedTest('audio'));
 if(!active){
  audio?.suspend().catch(()=>{});
  if(!window.__tzgFilePickerOpen)save();
 }else{
  if($('audioCheck').checked)audio?.resume().catch(()=>{});
  recoverMenuDialogs(document);
  $('settingsShield').hidden=true;
  resetFrameTiming();
  resizeViewport();
  homeExperiment?.resume();
  restartFade.recover();
  if(!webglLost&&$('mapDialog').open)drawAtlas();
 }
 updateGraphicsRecovery();
});
window.addEventListener('tzg-landscape-shown',()=>{
 if(!started&&!homeExperiment?.active)return;
 for(const dialog of document.querySelectorAll('dialog[open]')){
  if(dialog.matches('#startupLandscape,.avatarCropPanel'))continue;
  if(dialog.dataset.fallbackModal===undefined&&!dialog.matches(':modal'))continue;
  if(dialog.dispatchEvent(new window.Event('cancel',{cancelable:true})))dialog.close?.();
 }
 recoverMenuDialogs(document);
});
window.addEventListener('tzg-landscape-dismissed',()=>{
 recoverMenuDialogs(document);
 $('settingsShield').hidden=true;
 resetLifecycleInput(lifecycle.active());
});
window.addEventListener('tzg-signed-out',()=>{
 started=false;paused=false;
 sfx.stopAmbience('home');
 closeGameMenus();homeExperiment?.close();
 document.body.classList.remove('gameplayReady');
});
clampLayouts();updateJournal();$('bootStatus').textContent=surface.active?'Ready · '+surface.body.name+' / Pad 01':'Ready · '+flight.system+(flight.system===PROTO_SYSTEM?'':' system');if(!window.__loadingSources)$('launchBtn').disabled=false;$('launchBtn').textContent='PLAY';$('rendererNote').textContent=compatibility?'Compatibility renderer · simplified graphics': '3D renderer · adaptive terrain';

// Planetarium interaction layer: free camera, orbiting and remembered viewpoints.
let cleanView=false,bookmarks=[];
try{bookmarks=JSON.parse(localStorage.getItem('cosmic-places-v4'))||[]}catch{}
function applySceneExposure(exposure){
 if(renderer.toneMappingExposure===exposure)return;
 renderer.toneMappingExposure=exposure;
 if(compatibility)(renderer.canvas||renderer.domElement).style.setProperty('--scene-exposure',exposure/1.05);
}
function syncExplorer(){if($('shipCameraMode'))$('shipCameraMode').value=shipCameras.mode;writeUI($('landBtn'),explorer.enabled?'↓ Surface':'↓ Land');document.body.classList.toggle('explorer',explorer.enabled);$('cameraMode').value=explorer.enabled?'free':shipCameras.mode;writeUI($('modeBtn'),explorer.enabled?'◎ Free camera':'◎ Free camera · 100 RC');$('travelScale').value=explorer.exponent;$('travelSpeed').textContent=formatSpeed(explorer.speed);$('freeSpeed').value=explorer.exponent;$('freeSpeedValue').textContent=formatSpeed(explorer.speed);$('fovSlider').value=explorer.fov;$('exposureSlider').value=explorer.exposure;$('labelsCheck').checked=explorer.labels;$('pathsCheck').checked=explorer.paths;$('timeScale').value=explorer.timeScale;applySceneExposure(surface.active?1.2:explorer.exposure);$('exposureValue').textContent=explorer.exposure.toFixed(2)+'×';camera.near=explorer.enabled?.00001:.025;camera.updateProjectionMatrix();if(orbitPaths)orbitPaths.visible=explorer.paths&&flight.system==='Sol';$('orbitBtn').classList.toggle('active',!!explorer.orbit);}
function setMode(free,confirmed=false,after=null){if(experimental?.isolated)return false;if(flight.nav?.kind==='warp'){syncExplorer();toast('Camera mode locked during warp');return false}if(free===explorer.enabled)return true;if(surface.active&&free){$('cameraMode').value='ship';toast('Free camera unlocks after leaving the body');return false}if(free&&!confirmed){$('cameraMode').value='ship';freeCameraConfirmation.request(()=>{if(setMode(true,true))after?.()});return false}if(free){const payment=payFreeCamera(economy);if(!payment.ok){$('cameraMode').value='ship';toast(payment.message);return false}}explorer.cancelOrbit();flight.cancel();clearInputs();explorer.enabled=free;shipCameras.select('chase');cockpit=false;stableCamera=false;$('orbitZoom').hidden=true;document.body.classList.remove('cockpit');camQ.copy(flight.q);syncExplorer();updateSurfaceControls();save();return true}
const freeCameraConfirmation=installFreeCameraConfirmation(document,{economy,open,close:closeDialog});
function toggleClean(){if(training?.active()&&!cleanView)return;cleanView=!cleanView;document.body.classList.toggle('cleanView',cleanView);$('restoreInterface').hidden=!cleanView}
function startOrbit(){if(training?.active())return;if(flight.nav?.kind==='warp')return toast('Orbit unavailable during warp');if(surface.active)return toast('Orbit unlocks after leaving the body');routeActive=false;routeDelay=0;if(!explorer.enabled){setMode(true,false,startOrbit);return}if(explorer.beginOrbit(target)===false){if(flight.confirmationPending)return;sfx.play('error');return toast(flight.lastDenial||'Travel unavailable')}syncExplorer();}
function centerTarget(){if(surface.active)return;if(target.system!==flight.system)return toast('Go to this system first');flight.align(target);camQ.copy(flight.q)}
function updateExplorerHUD(){updateSurvey();hudSet(hudNode('renderStats'),'textContent',(compatibility?'COMPATIBILITY':Math.round(fpsAverage)+' FPS')+' · '+terrain.stats.patches+' terrain tiles');hudSet(hudNode('exploreSystem'),'textContent',flight.system.toUpperCase()+' / '+target.name.toUpperCase());hudSet(hudNode('exploreMotion'),'textContent',flight.nav?'GO TO · '+target.name:explorer.orbit?'ORBIT · '+explorer.orbit.b.name:explorer.enabled?'FREE CAMERA':'SPACECRAFT');hudSet(hudNode('exploreSpeed'),'textContent','Speed '+formatSpeed(explorer.enabled?(explorer.effectiveSpeed||explorer.speed):flight.vel.length()));hudSet(hudNode('exploreRange'),'textContent',target.system===flight.system?'Distance '+distanceText(Math.max(0,flight.pos.distanceTo(target.pos)-target.r)):'Distance '+destinationLightYears(target,flight.system,flight.pos).toFixed(2)+' Ly');hudClass(hudNode('orbitBtn'),'active',!!explorer.orbit);if(orbitPaths)orbitPaths.visible=explorer.paths&&flight.system==='Sol';}
const shipCameraSelect=document.createElement('select');shipCameraSelect.id='shipCameraMode';shipCameraSelect.setAttribute('aria-label','Ship camera mode');const cameraLabel=document.createElement('label');cameraLabel.textContent='Ship camera';cameraLabel.append(shipCameraSelect);$('sensitivity').closest('.settingsSection').append(cameraLabel);shipCameraSelect.onchange=e=>selectShipCamera(e.target.value);
const intervalLabel=document.createElement('label');intervalLabel.textContent='Cinematic Camera Interval';const intervalSelect=document.createElement('select');intervalSelect.id='cinematicCameraInterval';intervalSelect.setAttribute('aria-label','Cinematic Camera Interval');for(const seconds of [1,2,3,5,8,10,15,20,30]){const option=document.createElement('option');option.value=String(seconds);option.textContent=seconds+' seconds';option.selected=seconds===5;intervalSelect.append(option)}intervalSelect.value='5';intervalSelect.onchange=()=>{shipCameras.interval=Number(intervalSelect.value)||5};intervalLabel.append(intervalSelect);cameraLabel.after(intervalLabel);
for(let i=0;i<SHIP_CAMERA_MODES.length;i++){const option=document.createElement('option');option.value=SHIP_CAMERA_MODES[i];option.textContent=SHIP_CAMERA_NAMES[i];$('cameraMode').append(option);shipCameraSelect.append(option.cloneNode(true))}
$('cameraMode').onchange=e=>{if(e.target.value==='free')setMode(true);else if(setMode(false))selectShipCamera(e.target.value==='ship'?'chase':e.target.value)};$('modeBtn').onclick=()=>setMode(!explorer.enabled);$('travelScale').oninput=e=>{explorer.exponent=+e.target.value;syncExplorer()};$('orbitBtn').onclick=$('railOrbit').onclick=startOrbit;$('centerBtn').onclick=centerTarget;$('cleanBtn').onclick=$('restoreInterface').onclick=toggleClean;$('railSearch').onclick=()=>{open('mapDialog');$('search').focus()};$('railGo').onclick=()=>navigate('warp');$('railHome').onclick=()=>{setTarget(earth);navigate('warp')};$('fovSlider').oninput=e=>{explorer.fov=+e.target.value;syncExplorer()};$('exposureSlider').oninput=e=>{explorer.exposure=+e.target.value;syncExplorer()};$('labelsCheck').onchange=e=>{explorer.labels=e.target.checked;updateObjectLabels()};$('pathsCheck').onchange=e=>{explorer.paths=e.target.checked;syncExplorer()};$('timeScale').onchange=e=>explorer.timeScale=+e.target.value;
canvas.addEventListener('wheel',e=>{if(isBlocked())return;if((stableCamera||shipCameras.mode==='flyby')&&!crew.onFoot&&!explorer.enabled){e.preventDefault();zoomOrbit(e.deltaY);return}if(!explorer.enabled)return;e.preventDefault();if(e.ctrlKey){explorer.fov=clamp(explorer.fov+e.deltaY*.015,15,100)}else explorer.changeSpeed(-e.deltaY*.002);syncExplorer()},{passive:false});
function renderPlaces(){$('placesList').replaceChildren();if(!bookmarks.length){const p=document.createElement('p');p.textContent='No saved locations yet. Save this viewpoint to begin.';$('placesList').append(p)}for(const [i,b]of bookmarks.entries()){const row=document.createElement('div');row.className='placeRow';const go=document.createElement('button');go.textContent=b.name+' ↗';go.onclick=()=>{if(surface.active)return toast('Saved location travel is locked inside a body');const targetBody=bodies.find(x=>x.id===b.target);if(!targetBody||requireSystemUnlock(b.system)||requireSystemUnlock(targetBody.system))return;closeDialog($('placesDialog'));confirmWarp(targetBody,()=>{const price=economy.payWarp(targetBody,flight.system,flight.pos);if(!price.ok)return toast(price.message);explorer.cancelOrbit();flight.cancel();flight.system=b.system;flight.pos.fromArray(b.pos);flight.q.fromArray(b.q).normalize();stellar.restore();flight.landed=null;resetWarpCamera();setTarget(targetBody,true);})};const del=document.createElement('button');del.textContent='✕';del.setAttribute('aria-label','Delete saved viewpoint');del.onclick=()=>{bookmarks.splice(i,1);persistPlaces();renderPlaces()};row.append(go,del);$('placesList').append(row)}}
function persistPlaces(){try{localStorage.setItem('cosmic-places-v4',JSON.stringify(bookmarks))}catch{toast('Could not save this viewpoint')}}
$('railBookmarks').onclick=()=>{renderPlaces();open('placesDialog')};$('bookmarkBtn').onclick=()=>{stellar.bookmark();bookmarks.push({name:target.name+' · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),system:flight.system,target:target.id,pos:flight.pos.toArray(),q:flight.q.toArray()});bookmarks=bookmarks.slice(-30);persistPlaces();renderPlaces();toast('Viewpoint saved')};
const chooseCaptureMethod=installCaptureMethods(),captureRenderFrame=()=>proto?.transit?proto.frame(0,true):experimental?.runtime?effects.render(experimental.runtime.scene,experimental.runtime.camera,graphics):effects.render(surface.active?surfaceView.scene:scene,camera,graphics);
installScreenshot($('railPhoto'),{renderFrame:captureRenderFrame,choose:chooseCaptureMethod,name:()=>'The-Zero-Gravity-Web-'+target.name.replace(/[^a-z0-9]/gi,'-')+'.png',toast});
installVideoRecorder($('railRecord'),{renderFrame:captureRenderFrame,choose:chooseCaptureMethod,getAudio:()=>sfx.captureAudio(),toast});
const updateLogs=installUpdateLogs(document,{toggle:[$('updateLogsBtn'),$('settingsUpdateLogs')],open:id=>{clearInputs();closeDialog($('settingsDialog'));const dialog=$(id);if(dialog.show)dialog.show();else dialog.setAttribute('open','')},close:closeDialog});
for(const [name,caption]of [['Earth','Oceans, clouds and a familiar horizon'],['Saturn','The rings of a gas giant'],['Moon','Craters in the sunlight'],['Proxima b','An imagined nearby world'],['Sagittarius A*','At the heart of the Milky Way'],['Carina Nebula','Clouds of gas and distant stars'],['TRAPPIST-1 e','A small world around a red dwarf']]){const b=bodies.find(b=>b.name===name);if(!b)continue;const button=document.createElement('button');const title=document.createElement('strong'),sub=document.createElement('small');title.textContent=name;sub.textContent=caption;button.append(title,sub);button.onclick=()=>{if(surface.active)return toast('Launch and leave the body before starting a tour');closeDialog($('tourDialog'));setTarget(b);if(!explorer.enabled&&!setMode(true,false,()=>button.onclick()))return;if(explorer.beginOrbit(b)===false){sfx.play('error');toast(flight.lastDenial||'Travel unavailable')}syncExplorer()};$('tourList').append(button)}$('tourBtn').onclick=()=>open('tourDialog');
const orbitPaths=new T.Group(),solarCenter=bodies.find(b=>b.name==='Sun').pos.clone();for(const b of bodies.filter(b=>b.system==='Sol'&&['TERRESTRIAL PLANET','GAS GIANT','ICE GIANT'].includes(b.type))){const r=b.pos.distanceTo(solarCenter),points=[];for(let i=0;i<256;i++){const a=i/256*Math.PI*2;points.push(V(Math.cos(a)*r,0,Math.sin(a)*r))}const g=new T.BufferGeometry().setFromPoints(points);orbitPaths.add(new T.LineLoop(g,new T.LineBasicMaterial({color:0x66839a,transparent:true,opacity:.22,depthWrite:false})))}scene.add(orbitPaths);orbitPaths.visible=false;syncExplorer();

const labelDepth=new WorldLabelDepth();camera.userData.labelDepth=labelDepth;
const labelLayer=document.createElement('div');labelLayer.id='objectLabels';document.body.append(labelLayer);const objectLabels=new Map(),visibleObjectLabels=new Set();
function updateObjectLabels(){
 labelDepth.begin(surface.active?surfaceView.scene:scene,camera,performance.now()*.001,(surfaceStream.collisionRevision||0)+':'+(economy.placementRevision||0));
 const concealed=!!(warpTunnel.enclosed||proto?.labelsHidden||!explorer.labels||
  surface.active&&crew.onFoot&&(crew.lift?.riding||crew.inCave&&crew.pos.y< -16));
 if(labelLayer.hidden!==concealed)labelLayer.hidden=concealed;
 if(labelLayer.hidden){
  for(const node of visibleObjectLabels)node.hidden=true;
  visibleObjectLabels.clear();return;
 }
 const staleLabels=new Set(visibleObjectLabels);
 const family=surface.active?null:localMoonFamily(bodies,flight.pos,flight.system),labelOccluders=surface.active?[]:bodies.filter(b=>b.system===flight.system&&(b.solid||b.type==='STAR'||/GIANT|BLACK HOLE/.test(b.type)));
 const candidates=[];
 for(const b of surface.active?[]:bodies){
  if(b.type==='WORMHOLE'&&b.expired)continue;if(b.type==='WORMHOLE'&&b.system===flight.system){const relative=b.pos.clone().sub(flight.pos),point=labelProjection(relative,camera,innerWidth,innerHeight);if(point){const depth=-relative.clone().applyMatrix4(camera.matrixWorldInverse).z;point.y=Math.max(24,point.y-b.r*3/Math.max(depth,b.r)*innerHeight/(2*Math.tan(camera.fov*Math.PI/360))-12);candidates.push({b,point,distance:flight.pos.distanceTo(b.pos)})}continue;}
  if(b===target)continue;if(!bodyLabelAllowed(b,flight.system,family)||!labelFilterAllows(b,labelFilters))continue;
  const relative=b.pos.clone().sub(flight.pos),point=labelProjection(relative,camera,innerWidth,innerHeight);
  if(point&&!labelOccluded(flight.pos.clone().add(camera.position),b,labelOccluders)){const depth=-relative.clone().applyMatrix4(camera.matrixWorldInverse).z;point.y-=b.r/Math.max(depth,b.r)*innerHeight/(2*Math.tan(camera.fov*Math.PI/360))+10;candidates.push({b,point,distance:flight.pos.distanceTo(b.pos)})}
 }
 const surfaceSky=surface.active?surface.skyBodies||[]:[];
 const localBodies=surfaceSky.map(o=>({id:o.body.id,pos:o.direction.clone().multiplyScalar(6000).add(camera.position),r:o.radius}));
 for(const [index,item] of surfaceSky.entries()){if(item.body===target)continue;if(!meaningfulBodyLabel(item.body)||item.direction.y<=0||!labelFilterAllows(item.body,labelFilters))continue;const point=labelProjection(item.direction.clone().multiplyScalar(6000).add(camera.position),camera,innerWidth,innerHeight);if(point&&!labelOccluded(camera.position,localBodies[index],localBodies)){const depth=-item.direction.clone().applyQuaternion(camera.quaternion.clone().invert()).z;point.y-=item.radius/6000/Math.max(.01,depth)*innerHeight/(2*Math.tan(camera.fov*Math.PI/360))+10;candidates.push({b:item.body,point,distance:item.distance})}}
 const cross=target.system!==flight.system,relative=destinationOffset(target,flight.system,flight.pos);
 if((target.type!=='WORMHOLE'||cross)&&(!surface.active||cross)&&labelFilterAllows(target,labelFilters)){const point=labelProjection(relative,camera,innerWidth,innerHeight);if(point)candidates.push({b:target,point,distance:relative.length(),locked:true,cross})}
 else if(target.type!=='WORMHOLE'&&labelFilterAllows(target,labelFilters)){const item=(surface.skyBodies||[]).find(item=>item.body===target);if(item){const point=labelProjection(item.direction.clone().multiplyScalar(6000).add(camera.position),camera,innerWidth,innerHeight);if(point)candidates.push({b:target,point,distance:item.distance,locked:true})}}
 candidates.sort((a,b)=>(a.b.type==='WORMHOLE'?-1:b.b.type==='WORMHOLE'?1:0)||(a.b===target?-1:b.b===target?1:0)||((a.b.parent===family?0:1)-(b.b.parent===family?0:1))||a.distance-b.distance);
 for(const {b,point,distance,locked,cross}of candidates.filter((c,i)=>c.b.type==='WORMHOLE'||c.b===target||!c.b.parent&&/PLANET|GIANT|STAR|BLACK HOLE/.test(c.b.type)||i<16)){
  const skyItem=surface.active?(surface.skyBodies||[]).find(item=>item.body===b):null;const anchor=surface.active?skyItem?.mesh?.getWorldPosition(V()):b.pos.clone().sub(flight.pos);
  if(b.type!=='WORMHOLE'&&anchor&&(labelDepth.bodyBlocked(anchor,skyItem?.mesh||b.mesh)||locked&&!surface.active&&!cross&&labelOccluded(flight.pos.clone().add(camera.position),b,labelOccluders)))continue;
  let node=objectLabels.get(b.id);
  if(!node){node=document.createElement('button');node.className='objectLabel';node.style.color=b.type==='BLACK HOLE'?'#f1c181':'#b6d4e6';node.onclick=()=>setTarget(b);objectLabels.set(b.id,node);labelLayer.append(node)}
  staleLabels.delete(node);visibleObjectLabels.add(node);
  if(node.hidden)node.hidden=false;
  const text=b.name+'\n'+(cross?destinationLightYears(b,flight.system,flight.pos).toFixed(2)+' Ly':distanceText(Math.max(0,distance-b.r)));
  if(node.textContent!==text)node.textContent=text;
  const title=b.type+(b.parent?' of '+b.parent:'')+(cross?' · Schematic intersystem distance':'');
  if(node.title!==title)node.title=title;
  const selected=String(b===target);
  if(node.getAttribute('aria-pressed')!==selected){
   node.classList.toggle('selected',b===target);
   node.setAttribute('aria-pressed',selected);
  }
  const left=Math.round(point.x)+'px',top=Math.round(point.y)+'px';
  if(node.style.left!==left)node.style.left=left;
  if(node.style.top!==top)node.style.top=top;
 }
 for(const node of staleLabels){node.hidden=true;visibleObjectLabels.delete(node)}
}



function updateSurvey(){const near=flight.nearest(),normal=flight.pos.clone().sub(near.pos).normalize(),alt=Math.max(0,flight.pos.distanceTo(near.pos)-near.r-surfacePadding(near,normal));hudSet(hudNode('surfaceReadout'),'textContent',flight.inHeatZone?'HEAT ZONE':near.solid&&alt<near.r*.2?'SURFACE · '+near.name+' · '+(alt*100000).toFixed(0)+' m':'DEEP SPACE');hudSet(hudNode('adaptiveSpeed'),'checked',explorer.adaptive);hudSet(hudNode('objectRadius'),'textContent',(target.r*100).toLocaleString(undefined,{maximumFractionDigits:1})+' km');hudSet(hudNode('objectClass'),'textContent',target.fictional?'SIMULATED':target.type==='EXOPLANET'?'REAL WORLD / IMAGINED SURFACE':'CATALOG OBJECT');}
$('adaptiveSpeed').onchange=e=>explorer.adaptive=e.target.checked;$('adaptiveGraphics').onchange=e=>adaptiveResolution=e.target.checked;

$('objectFilter').onchange=$('catalogSort').onchange=()=>{renderCatalog();drawAtlas()};$('quickFind').onclick=()=>{open('mapDialog');$('search').focus()};
let route=[],routeActive=false,routeIndex=0,routeDelay=0;try{route=(JSON.parse(localStorage.getItem('cosmic-route-v5'))||[]).filter(id=>bodies.some(b=>b.id===id)).slice(0,8)}catch{}
function storeRoute(){try{localStorage.setItem('cosmic-route-v5',JSON.stringify(route))}catch{}}
function renderRoute(){$('routeList').replaceChildren();route.forEach((id,i)=>{const b=bodies.find(b=>b.id===id),row=document.createElement('div');row.className='placeRow';const title=document.createElement('button');title.textContent=(i+1)+'. '+b.name+(routeActive&&i===routeIndex?' · ACTIVE':'');title.onclick=()=>{setTarget(b);closeDialog($('routeDialog'))};const del=document.createElement('button');del.textContent='✕';del.onclick=()=>{route.splice(i,1);routeActive=false;storeRoute();renderRoute()};row.append(title,del);$('routeList').append(row)});$('routeEmpty').hidden=route.length>0;$('startRoute').disabled=route.length===0;$('routeProgress').textContent=routeActive?'ROUTE '+(routeIndex+1)+' / '+route.length:route.length+' planned stops'}
function nextStop(){const next=bodies.find(b=>b.id===route[routeIndex]);if(next&&requireSystemUnlock(next.system)){routeActive=false;return}if(routeIndex>=route.length){routeActive=false;toast('Route complete · '+route.length+' destinations visited');renderRoute();return}setTarget(bodies.find(b=>b.id===route[routeIndex]));navigate('warp',true);renderRoute()}
function routeStep(dt){if(!routeActive)return;if(flight.event?.type==='arrive'){routeDelay=2.5;routeIndex++;flight.event=null;renderRoute()}if(routeDelay>0){routeDelay-=dt;if(routeDelay<=0)nextStop()}}
$('routeBtn').onclick=()=>{renderRoute();open('routeDialog')};$('addStop').onclick=()=>{if(requireSystemUnlock(selected.system))return;if(route.length>=8)return toast('Route supports up to eight stops');route.push(selected.id);storeRoute();renderRoute();toast(selected.name+' added to route')};$('startRoute').onclick=()=>{if(surface.active)return toast('Launch and leave the body before starting a route');closeDialog($('routeDialog'));routeActive=true;routeIndex=0;routeDelay=0;nextStop()};$('stopRoute').onclick=()=>{routeActive=false;routeDelay=0;stop();renderRoute()};$('clearRoute').onclick=()=>{routeActive=false;route=[];storeRoute();renderRoute()};

function enterSurface(body,spawn=false,recovering=false){if(experimental?.isolated)return;if(body?.landable===false)return toast('This small object has no landing surface. Choose a main asteroid.');if(!recovering)bodyTransition.play('enter',body);shipBoost.selected=false;shipBoost.active=false;boostSelected=false;flight.boostWindow=false;flight.speedCapHeld=0;if(spawn){stableCamera=false;shipCameras.select('chase');shipCameras.valid=false}explorer.cancelOrbit();routeActive=false;surface.enter(body,spawn);explorer.enabled=false;if(spawn){cockpit=false;orbitDistance=16}document.body.classList.toggle('cockpit',cockpit);$('orbitZoom').hidden=true;if(!spawn&&stableCamera)camQ.premultiply(new T.Quaternion().setFromRotationMatrix(surfaceFrame(body,surface.normal,bodies))).normalize();else camQ.copy(flight.q);clearInputs();terrain.clear();setTarget(body,true);syncExplorer();updateSurfaceControls();visited.add(body.name);awardDiscovery(body);surfaceView.build();prospecting.key='';prospecting.sync();}
function launchSurface(){if(training&&!training.launch())return;if(surface.requestLaunch()){clearInputs();updateSurfaceControls();updateSurfaceHUD();toast('Launch sequence started · T minus 5 seconds')}else toast('Launch is available while resting on the surface')}
function handleSurfaceEvent(e){if(!e)return;if(e.type==='obstacleContact'){const landing=surface.requestLand(true);clearInputs();syncThrottle();if(performance.now()-(handleSurfaceEvent.obstacleAt||0)>2000){handleSurfaceEvent.obstacleAt=performance.now();toast(landing?'Obstacle contact · landing on nearby clear ground':'Ship blocked by '+e.obstacle)}return;}if(e.type==='coreContact'){predictImpact('Gas Giant Core Collision');return;}if(e.type==='ignition'){sfx.play('launch');}if(e.type==='ignition')toast('Liftoff · hold Space for thrust · WASD steer · Q / E roll');if(e.type==='touchdown'){sfx.play('land');clearInputs();syncThrottle();visited.add(e.b.name);updateJournal();save();toast('Touchdown · engines off · ship resting on landing gear')}if(e.type==='exit'){bodyTransition.play('leave',e.b);if(!hasAtmosphere(e.b)&&!hasGlobeMode(e.b))flight.cruiseSpeed=0;flight.speedCapHeld=0;prospecting.layer.hidden=true;forestry.label.hidden=true;clearInputs();if(stableCamera&&(hasAtmosphere(e.b)||hasGlobeMode(e.b)))camQ.premultiply(new T.Quaternion().setFromRotationMatrix(surfaceFrame(e.b,surface.normal,bodies)).invert()).normalize();else camQ.copy(flight.q);camera.far=180000000;camera.near=.025;camera.updateProjectionMatrix();scene.add(ship);updateSurfaceControls();save();}}
function updateSurfaceControls(){hudSet(hudNode('orbitZoom'),'hidden',!(stableCamera||shipCameras.mode==='flyby')||crew.onFoot||explorer.enabled);hudClass(document.body,'insideBody',surface.active);for(const id of ['warpBtn','approachBtn','railGo','railOrbit','railHome','orbitBtn','centerBtn','modeBtn']){hudSet(hudNode(id),'disabled',surface.active);hudSet(hudNode(id),'hidden',surface.active);}hudSet(hudNode('landBtn'),'disabled',!canLandHere(surface));writeUI(hudNode('landBtn'),'↓ Land');hudSet(hudNode('alignBtn'),'disabled',surface.active);hudSet(hudNode('alignBtn'),'hidden',surface.active);hudSet(hudNode('landBtn'),'hidden',!canLandHere(surface));hudSet(hudNode('surfacePanel'),'hidden',!surface.active||explorer.enabled);hudSet(hudNode('surfaceLaunchBtn'),'disabled',crew.onFoot||!surface.onGround||surface.phase==='countdown');hudSet(hudNode('surfaceLandBtn'),'disabled',!canLandHere(surface));hudSet(hudNode('surfaceAbortBtn'),'disabled',!surface.active||surface.phase==='parked');hudClass(document.body,'onFoot',crew.onFoot);hudSet(hudNode('exitShipBtn'),'disabled',crew.onFoot?!crew.canBoard:!surface.onGround||surface.phase!=='parked');writeUI(hudNode('exitShipBtn'),crew.onFoot?'Board ship · F':'Leave ship · F');hudSet(hudNode('walkHint'),'hidden',!crew.onFoot);writeUI(hudNode('walkHint'),crew.onFoot?(crew.canBoard?'Board ship · F':'Ship '+crew.distance.toFixed(0)+' m · walk back to board'):'');hudSet(hudNode('launchCountdown'),'hidden',surface.phase!=='countdown');const second=Math.ceil(surface.remaining);if(surface.phase==='countdown'&&second!==updateSurfaceControls.lastSecond)sfx.play('countdown');updateSurfaceControls.lastSecond=second;hudSet(hudNode('countdownNumber'),'textContent',second);hudSet(hudNode('launchCountdown').dataset,'stage',second>=4?'green':second>=2?'yellow':'red');hudSet(hudNode('countdownBody'),'textContent',surface.body?.name||'');updateReferenceHUD({surface,crew,flight,boostSelected,explorer,shipBoost});}
function updateSurfaceHUD(){const restricted=hasAtmosphere(surface.body)&&surface.altitude>=800;for(const id of ['landBtn','surfaceLandBtn']){hudAttr(hudNode(id),'aria-disabled',String(restricted));hudSet(hudNode(id),'title',restricted?LANDING_MESSAGE:'Guided landing');}const b=surface.body,gas=!b.solid,alt=signedAltitude(surface,crew),speed=crew.onFoot?(crew.moving?(flight.input.boost?8:4):0):surface.vel.length();hudSet(hudNode('surfaceBody'),'textContent',gas?b.name.toUpperCase()+' / FLY AWAY FROM CORE TO EXIT':b.name.toUpperCase()+' / SPACE AT '+surface.exitHeight+' M');hudSet(hudNode('objectRadius'),'textContent',(b.r*100).toLocaleString()+' km');hudSet(hudNode('objectClass'),'textContent',b.fictional?'SIMULATED SURFACE':'LOCAL SURFACE');writeUI(hudNode('surfacePhase'),crew.onFoot?(crew.inCave?'UNDERGROUND':onFootCamera.firstPerson?'ON FOOT · FIRST PERSON':'ON FOOT · THIRD PERSON'):surface.phase==='parked'?'ON LANDING GEAR':surface.phase==='countdown'?'PREPARING FOR LAUNCH':surface.phase==='flying'?'FREE FLIGHT':surface.phase.toUpperCase());hudSet(hudNode('surfaceTelemetry'),'textContent',gas?'Core distance '+surface.coreDistance.toFixed(0)+' / '+surface.exitDistance+' m · '+speed.toFixed(1)+' m/s':alt.toFixed(1)+' m altitude · '+speed.toFixed(1)+' m/s · Space at '+surface.exitHeight+' m');hudSet(hudNode('range'),'textContent','LOCAL SURFACE');setSpeedReadout(speed.toFixed(1),'m/s');hudSet(hudNode('speedBar').style,'width',clamp(speed,0,100)+'%');hudSet(hudNode('altitude'),'textContent',alt.toFixed(1)+' m');hudSet(hudNode('nearest'),'textContent','SURFACE / '+b.name.toUpperCase());writeUI(hudNode('modeText'),surface.phase.toUpperCase());writeUI(hudNode('shipStatus'),surface.onGround?'GROUND CONTACT':'SURFACE FLIGHT');writeUI(hudNode('gearStatus'),'LANDING GEAR '+(flight.gear?'DEPLOYED':'RETRACTED'));hudSet(hudNode('location'),'textContent',b.name+' / LOCAL SURFACE');hudSet(hudNode('eta'),'textContent',surface.phase==='countdown'?Math.ceil(surface.remaining)+' s':'—');hudSet(hudNode('navInfo').style,'display','none');hudSet(hudNode('reticle').style,'display','none');hudSet(hudNode('surfaceReadout'),'textContent','INSIDE '+b.name+' · SPACE DRIVE LOCKED');}
function footCameraClear(start,end){
 if(crew.inCave)return corridorFraction(start,end,p=>miningLift.camera(p)??caveCameraBlocked(p,surface.body));
 const solids=[...(surface.collisions?.query(Math.min(start.x,end.x)-.2,Math.min(start.z,end.z)-.2,Math.max(start.x,end.x)+.2,Math.max(start.z,end.z)+.2)||[])];
 const fraction=corridorFraction(start,end,p=>(miningLift.camera(p)??(p.y<surfaceHeight(p.x,p.z)+.2))||solids.some(b=>p.x>b.min.x-.2&&p.x<b.max.x+.2&&p.y>b.min.y-.2&&p.y<b.max.y+.2&&p.z>b.min.z-.2&&p.z<b.max.z+.2));
 const hit=shipCameraHit(surface,start,end);
 return hit===null?fraction:Math.min(fraction,Math.max(0,(hit-.25)/start.distanceTo(end)));
}
const renderFeet=V(),capsuleRotation=new T.Quaternion(),capsuleUp=new T.Vector3(0,1,0),capsuleGround=new T.Vector3();
function updateCapsule(dt,visualFeet=crew.pos){if(capsuleCharacter.group.parent!==surfaceView.scene)surfaceView.scene.add(capsuleCharacter.group);const rotation=capsuleRotation.setFromAxisAngle(capsuleUp,crew.facingYaw),ground=crew.ground();capsuleCharacter.update({feet:visualFeet,rotation,swimming:crew.swimming,time:performance.now()*.001,walkPhase:crew.renderStride(accumulator*60),moving:crew.moving,running:!!flight.input.boost,vertical:crew.velocityY,grounded:crew.pos.y<=ground+.04,groundPoint:capsuleGround.set(visualFeet.x,crew.ground(visualFeet.x,visualFeet.z),visualFeet.z),holding:!!economy.held||!!economy.toolKind,action:economy.swing>0?Math.sin((1-economy.swing/.36)*Math.PI):0,tool:economy.toolKind,visible:!onFootCamera.firstPerson});}
function mountThirdPersonItems(){if(!crew.onFoot||onFootCamera.firstPerson){if(prospecting.pickaxe)prospecting.pickaxe.scale.setScalar(.45);return;}const socket=capsuleCharacter.rightGrip;if(prospecting.pickaxe)prospecting.pickaxe.scale.setScalar(.72);const swing=economy.swing>0?Math.sin((1-economy.swing/.36)*Math.PI):0;mountAtGrip(prospecting.pickaxe,socket,'pickaxe',{swing});mountAtGrip(prospecting.heldRock,socket,'resource');mountAtGrip(building.shovel,socket,'shovel');const held=building.heldItem;if(held?.group.visible)mountAtGrip(held.group,socket,economy.toolKind==='saw'?'saw':held.type,{swing,mesh:held.mesh});if(building.heldTorchLight.intensity&&held?.mesh?.userData.flame){held.mesh.userData.flame.getWorldPosition(building.heldTorchLight.position);building.heldTorchLight.position.y+=.06}}

function renderSurface(dt,blocked){
 $('walkDive').hidden=!(crew.onFoot&&crew.swimming)
 $('walkJump').setAttribute('aria-label',crew.swimming?'Swim up':'Jump')
 if(ship.parent!==surfaceView.scene)surfaceView.scene.add(ship);surfaceView.update(performance.now()*.001,shipRig,blocked?0:dt);ship.position.copy(surface.pos);if(surface.phase==='parked'||surface.phase==='countdown'){const offset=shipRig.padOffset.clone().applyQuaternion(flight.q);ship.position.add(offset)}ship.quaternion.copy(flight.q);const gas=surface.phase==='gas',standing=surface.phase==='parked'||surface.phase==='countdown';shipRig.model.rotation.x=standing?Math.PI/2:0;shipRig.exhaust.rotation.x=standing?Math.PI/2:0;surface.shipRig=shipRig;ship.visible=true;shipRig.gear.visible=flight.gear;shipRig.flames.forEach(f=>{f.visible=surface.launched&&(!gas||surface.vel.length()>.01);f.scale.z=.25+Math.min(1,(flight.cruiseSpeed||0)/150);f.material.opacity=.65});if(camera.near!==.05||camera.far!==300000||camera.fov!==explorer.fov){camera.near=.05;camera.far=300000;camera.fov=explorer.fov;camera.updateProjectionMatrix()}if(crew.onFoot){const visualFeet=crew.renderPosition(accumulator*60,renderFeet);onFootCamera.apply(camera,{dt,feet:visualFeet,view:crew.quaternion(),clear:footCameraClear});updateCapsule(dt,visualFeet)}else{capsuleCharacter.group.visible=false;onFootCamera.valid=false;const view=stableCamera?camQ:surface.onGround||surface.phase==='countdown'?crew.quaternion():camQ;camera.quaternion.copy(view);if(cockpit){camera.quaternion.copy(flight.q).multiply(shipRig.model.quaternion);if(standing)camera.quaternion.multiply(crew.quaternion());cameraOffset.copy(shipRig.cockpitPosition).applyQuaternion(shipRig.model.quaternion).applyQuaternion(flight.q);}else cameraOffset.set(0,gas?3.4:4.8,stableCamera?orbitDistance:gas?13.5:16).applyQuaternion(view);camera.position.copy(surface.pos).add(cameraOffset);if(!cockpit){shipCameraSubject(shipRig,cameraSubject);if(stableCamera)placeSubjectOrbit(camera,camQ,cameraSubject,orbitDistance,{up:cameraUp,groundAt:surface.body.solid?orbitGround:null});else if(surface.body.solid)camera.position.y=Math.max(camera.position.y,surface.floor+1)}}applyShipCamera(dt);if(surfaceView.skyDome)surfaceView.skyDome.position.copy(camera.position);surfaceView.updateCrew(crew,camera);camera.updateMatrixWorld();surfaceView.celestial.update(camera);if(!pausedTest('cave'))caves.update(surface.body,crew);
 const sealed=crew.onFoot&&(miningLift.riding||crew.inCave&&crew.pos.y< -16);
 surfaceStream.group.visible=!sealed;
 const highFlight=!crew.onFoot&&surface.altitude>1350&&surfaceStream.drift?.seated&&!bodyTransition.loading&&surfaceView.transition.hidden.size>0;
 if(highFlight){
  if(surfaceStream.drift.clouds)for(const obj of surfaceStream.drift.root.children)if(obj.userData.clouds)obj.visible=false;
  for(const cloud of surfaceView.atmoClouds||[])cloud.visible=false;
 }
 if(!highFlight&&((!sealed&&!pausedTest('terrain'))||surface.drift&&!surfaceStream.drift?.seated||bodyTransition.loading&&!sealed))surfaceStream.update(crew.onFoot?(crew.inCave?caves.anchor:crew.pos):surface.pos,graphics,{mobile:touch,compatibility,camera,dt,incremental:touch,deferOuter:!bodyTransition.loading&&touch&&($('mapDialog').hasAttribute('open')||!$('planetMapMenu').hidden)});
 if(surfaceStream.drift&&!surfaceStream.drift.seated&&surfaceStream.drift.progress===1){
  surfaceStream.drift.seated=true
  if(surface.phase==='parked'&&!crew.onFoot)seatPlayers(surface,crew)
 }
 building.update(camera);respawnStation.update(camera,blocked);sfx.weather(biomeWeather(surface.earthEnvironment,(crew.onFoot?crew.pos:surface.pos).x,(crew.onFoot?crew.pos:surface.pos).z), surface.body?.name==='Earth'&&!crew.inCave&&!blocked&&underWeatherClouds((crew.onFoot?crew.pos:surface.pos).y));if(!pausedTest('hud'))updateObjectLabels();if(!highFlight){if(!pausedTest('ore'))prospecting.update(camera,performance.now()/1000);forestry.update(camera)}mountThirdPersonItems();updateMovementSound(dt);if(!highFlight&&!miningLift.riding&&!pausedTest('weather'))groundWeather.update(camera,surface.earthEnvironment,graphics,compatibility,touch);if(!miningLift.riding)globalShadows.update(dt,surface,crew,camera,capsuleCharacter.group.visible);if(!highFlight&&!miningLift.riding&&!pausedTest('weather'))earthWeatherFX.update(camera,surface,surface.earthEnvironment,graphics,cockpit,compatibility);const entry=shipFlightFX.update(dt,performance.now()*.001,{flight,surface,crew,camera,quality:graphics,mobile:touch,enabled:shipTrails,paused:blocked});sfx.airflow(blocked||entry.plasma<=.002?0:entry.wind);surfaceView.transition.update(shipRig,blocked&&!bodyTransition.loading?0:dt,camera);updateSurfaceAir(surfaceView);effects.entryHeat=entry.plasma;effects.entryTime=performance.now()*.001;effects.mobile=touch;surfaceNeon.update(performance.now()*.001,camera,!miningLift.riding&&!highFlight&&!pausedTest('shadows')&&surfaceView.transition.cover.mode!=='orbit');multiplayer?.update(dt,pausedTest('peers')?null:surfaceView.scene,null,camera);const drawSurface=()=>testDraw(()=>effects.render(surfaceView.scene,camera,graphics,{surface:true}),true);
 if(miningLift.riding)miningLift.renderCabin(capsuleCharacter.group,()=>caves.render(drawSurface));
 else if(crew.inCave&&!pausedTest('cave'))caves.render(drawSurface);else if(crew.inCave||pausedTest('water'))drawSurface();else underwater(surfaceView,camera,drawSurface);bodyTransition.rendered(surface,surfaceView.transition,surfaceStream,textureCache);updateEarthReadout();if(compatibility)glare.update(camera,bodies,flight,surface,[ship,surfaceView.transition.globe,surfaceView.minerals,prospecting.group,surfaceView.celestial.group,prospecting.pickaxe,prospecting.heldRock,surfaceStream.group,building.group]);}
$('surfaceLaunchBtn').onclick=launchSurface;$('surfaceLandBtn').onclick=()=>navigate('land');$('surfaceAbortBtn').onclick=()=>{if(surface.phase==='countdown'){surface.abort();toast('Countdown cancelled')}else navigate('land')};
for(const box of document.querySelectorAll('[data-label-category]')){box.id||='labelFilter-'+box.dataset.labelCategory;box.checked=labelFilters[box.dataset.labelCategory];box.onchange=()=>{labelFilters[box.dataset.labelCategory]=box.checked;updateObjectLabels();save()}}
gyroControls=installGyroControls({mobile:touch,active:()=>!isBlocked()&&!crew.onFoot&&!explorer.enabled&&!flight.nav&&!experimental?.isolated&&(!surface.active||surface.launched)});
updateSurfaceControls();if(surface.active){surfaceView.build();updateSurfaceHUD()}

function toggleCrew(){if(training&&!training.board())return;sfx.play('equip');if(!surface.active)return toast('Leave ship is available after landing on a world');if(crew.onFoot){if(!crew.board())return;toast('Back aboard · ship controls ready')}else{if(!crew.leave())return toast('Land and wait for ground contact before leaving');}clearInputs();document.body.classList.remove('cockpit');cockpit=false;updateSurfaceControls();updateSurfaceHUD()}
$('exitShipBtn').onclick=toggleCrew;setupIcons();

function persistEconomy(){if(globalThis.__tzgGuest){training?.saveGuest();return;}if(cloudAccounts){playerAccount?.changed();const uid=playerAccount?.loadedId;if(uid)try{const {fp,rc,inventory,...world}=economy.serialize();localStorage.setItem('tzg-world-'+uid,JSON.stringify(world))}catch{}return}try{localStorage.setItem('cosmic-economy-v8',JSON.stringify(economy.serialize()))}catch{}}
function awardDiscovery(body){if(body?.proto||body?.hiddenSystem)return;playerAccount?.rewards?.visit(body);const reward=economy.visit(body);if(reward){sfx.play('discover');toast('Discovered '+body.name+' · +'+reward+' RC')}}
function equipItem(key){if(!key||!crew.onFoot)return;if(economy.equip(key)){sfx.play('equip');inventoryUI?.render(true);updateEconomyHUD()}}
function openTrade(){if(!economy.canSell(surface,crew))return toast('Walk to the front of Earth Trade · within 10 m');tradeUI.render();open('tradeDialog')}
function openInventory(){if($('inventoryDialog').open)return closeDialog($('inventoryDialog'));if(!crew.onFoot)return toast('Leave your ship to open inventory');inventoryUI.render(true);open('inventoryDialog');$('inventoryBtn').textContent='Close Inventory'}
function tradeMinerals(keys){if(!Array.isArray(keys)){openTrade();return}if(training&&!training.canSell(keys))return;const result=training?training.sell(keys):economy.sell(keys,surface,crew);if(!result.ok){sfx.play('error');toast(result.message);$('tradeStatus').textContent=result.message;return}training?.event('sell');sfx.play('sell');toast('Sold '+result.count+' items · +'+result.fp+' FP +'+result.rc+' RC'+(result.respawn?' · all minerals and trees respawned':''));$('tradeStatus').textContent=result.respawn?'Cargo sold · every world’s minerals and trees have respawned':'Selected cargo sold';prospecting.key='';prospecting.sync();inventoryUI.render(true);tradeUI.render()}
function cutTree(id){if(isBlocked()||!crew.onFoot)return;const result=economy.cutTree(id===undefined?forestry.pick(camera):id,surface.body,crew.eye(),crew.onFoot);if(result.ok||result.swing)sfx.play('swing');if(!result.ok){if(result.reason)toast(result.reason);return}sfx.play(result.collected?'treeFall':'treeCut');if(result.collected){sfx.play('pickup');toast('Tree cut · +'+result.qty+' TreeLogs')}inventoryUI.render(true);forestry.update(camera)}
function digSnow(camera,x=0,y=0){const result=groundWeather.dig(camera,x,y);if(!result)return false;economy.add('snow-ball',result.qty);economy.changed();persistEconomy();inventoryUI?.render(true);sfx.play('dig');sfx.play('pickup');toast('+'+result.qty+' SnowBalls');return true}
function tapResource(x,y){
 if(isBlocked()||!crew.onFoot||building.interact(camera,x,y))return;
 const mineral=prospecting.pick(camera,x,y,true);
 if(mineral!=null&&economy.toolKind!=='pickaxe'){toast('Hold your pickaxe to mine');return}
 if(digSnow(camera,x,y)||building.use(camera))return;
 if(economy.toolKind==='saw')cutTree(forestry.pick(camera,x,y));
 else if(economy.toolKind==='pickaxe')mineMineral(mineral??prospecting.pick(camera,x,y));
}
function mineMineral(id){if(training&&!training.mine())return;if(economy.toolKind==='shovel'){digSnow(camera);return}if(economy.toolKind==='saw'){cutTree();return}if(isBlocked()||!crew.onFoot)return;if(economy.toolKind!=='pickaxe'||economy.cooldown>0||!surface.body?.solid)return;
if(id===undefined)id=prospecting.pick(camera);const result=economy.hit(id,surface.body,crew.eye(),crew.onFoot);if(result.swing||result.ok)sfx.play('swing');if(!result.ok){return}sfx.play(result.collected?'break':'hit');if(result.collected){training?.event('mine',surface.body.id);sfx.play('pickup');toast('+1 '+result.node.name+' · '+result.node.fp+' FP sale value')}inventoryUI.render();prospecting.update(camera,performance.now()/1000)}
function updateEconomyHUD(){inventoryUI?.render();hudSet(hudNode('mineBtn'),'disabled',economy.equipped!=='pickaxe');const nearby=economy.canSell(surface,crew);hudClass(hudNode('tradeBtn'),'active',nearby);hudSet(hudNode('tradeRange'),'textContent',surface.active&&surface.body.name==='Earth'&&crew.onFoot?' · '+Math.round(crew.pos.distanceTo(TRADER))+' m':'');const cost=economy.quote(target,flight.system,flight.pos);hudSet(hudNode('warpCost'),'textContent',cost.fp===0&&cost.rc===0?'Warp FREE · '+target.name:'Warp '+cost.fp+' FP'+(cost.rc?' + '+cost.rc+' RC':''));hudSet(hudNode('miningHint'),'hidden',true);hudSet(hudNode('miningHint'),'textContent',economy.equipped==='pickaxe'?'Tap anywhere to mine a nearby mineral · 6 m reach':economy.held?'Holding '+economy.definition(economy.held.type).name+' · press 1 for pickaxe':'Empty hands · press 1 or tap Pickaxe');}
inventoryUI=new InventoryUI(economy,{open:openInventory,trade:tradeMinerals,equip:equipItem,select:key=>{economy.select(key);inventoryUI.render(true)}});
economy.onBlast=event=>{if(surface.active&&surface.body.id===event.body){building.blast(event);sfx.play('explosion');const shipDestroyed=applyShipBlast(surface,event);if(shipDestroyed){clearInputs();syncThrottle();updateSurfaceControls();save()}toast(shipDestroyed?'TNT destroyed the ship · replacement at the launch pad':'TNT blast · '+event.returned+' blocks returned · '+event.damaged+' minerals hit');prospecting.update(camera,performance.now()/1000)}};economy.onFuseTick=p=>{if(surface.active&&surface.body.id===p.body&&Math.hypot(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z)<80)sfx.play('tntFuse')};building.onPlace=()=>sfx.play('place');building.onRemove=()=>sfx.play('dig');
let soundState={fp:economy.fp,rc:economy.rc,items:new Map([...economy.inventory].map(([key,row])=>[key,row.qty]))};
economy.onChange=()=>{if(economy.fp>soundState.fp||economy.rc>soundState.rc)sfx.play('currencyAdded');if(economy.fp<soundState.fp||economy.rc<soundState.rc)sfx.play('currencyRemoved');if([...economy.inventory].some(([key,row])=>row.qty>(soundState.items.get(key)||0)))sfx.play('complete');soundState={fp:economy.fp,rc:economy.rc,items:new Map([...economy.inventory].map(([key,row])=>[key,row.qty]))};persistEconomy();inventoryUI?.render();if(tradeUI.dialog.open)tradeUI.render();};
function resetWarpCamera(){shipCameras.select('chase');shipCameras.blend=0;explorer.cancelOrbit();explorer.enabled=false;cockpit=false;stableCamera=false;orbitDistance=16;document.body.classList.remove('cockpit');$('flightCamera').setAttribute('aria-label','Camera: chase');$('orbitZoom').hidden=true;camQ.copy(flight.q);syncExplorer();updateSurfaceControls()}
function confirmWarp(body,action){if(requireSystemUnlock(body.system)){flight.confirmationPending=false;return false}const denial=flight.warpDenial(body);if(denial){flight.confirmationPending=false;toast(denial);return false}const guardedAction=()=>{if(requireSystemUnlock(body.system)){flight.confirmationPending=false;return}const denial=flight.warpDenial(body);if(denial){flight.confirmationPending=false;toast(denial);return}action()};const cost=training?.funded(body)?{fp:0,rc:0}:economy.quote(body,flight.system,flight.pos);pendingWarp={body,action:guardedAction};$('warpDestination').textContent=body.name;$('warpPrice').textContent=cost.fp===0&&cost.rc===0?'0 FP / 0 RC':cost.fp+' FP'+(cost.rc?' + '+cost.rc+' RC':'');$('warpFunds').textContent=economy.fp+' FP · '+economy.rc+' RC';$('warpConfirm').disabled=economy.fp<cost.fp||economy.rc<cost.rc;open('warpConfirmDialog')}
function cancelWarpConfirmation(){pendingWarp=null;approvedWarp=null;flight.confirmationPending=false;routeActive=false;closeDialog($('warpConfirmDialog'))}
$('warpCancel').onclick=$('warpDecline').onclick=cancelWarpConfirmation;
$('warpConfirmDialog').addEventListener('cancel',e=>{e.preventDefault();cancelWarpConfirmation()});
$('warpConfirm').onclick=()=>{const request=pendingWarp;if(!request)return;pendingWarp=null;closeDialog($('warpConfirmDialog'));flight.confirmationPending=false;request.action()};
flight.beforeNavigate=(body,mode,willWarp)=>{if(training?.active()&&(mode!=='warp'||!willWarp||!training.canWarp(body)))return false;if(experimental?.isolated)return false;flight.confirmationPending=false;if(requireSystemUnlock(body.system)){routeActive=false;return false}if(!willWarp)return true;if(approvedWarp!==body){flight.confirmationPending=true;confirmWarp(body,()=>{approvedWarp=body;const accepted=flight.navigate(body,mode);approvedWarp=null;if(accepted)toast('Warp charging · '+body.name);else toast(flight.lastDenial||'Warp unavailable')});return false}approvedWarp=null;const paid=training?.funded(body)?{ok:true}:economy.payWarp(body,flight.system,flight.pos);if(!paid.ok){flight.lastDenial=paid.message;return false}training?.event('warp',body);resetWarpCamera();sfx.play('warp');return true};

function selectShipCamera(mode){
 if(crew.onFoot||explorer.enabled||flight.nav?.kind==='warp'){if($('shipCameraMode'))$('shipCameraMode').value=shipCameras.mode;syncExplorer();return}
 if(!SHIP_CAMERA_MODES.includes(mode))return;
 shipCameras.select(mode);cockpitLook.reset();cockpit=mode==='cockpit';stableCamera=mode==='orbit';
 camQ.copy(camera.quaternion);shipCameras.up.copy(camera.up).normalize();drag=null;pinchPointers.clear();pinching=false;
 document.body.classList.toggle('cockpit',cockpit);$('orbitZoom').hidden=true;
 if($('shipCameraMode'))$('shipCameraMode').value=mode;const name=SHIP_CAMERA_NAMES[SHIP_CAMERA_MODES.indexOf(mode)];$('flightCamera').setAttribute('aria-label','Camera: '+name);syncExplorer();
}
const cameraBodyCenter=new T.Vector3(),cameraBodyDelta=new T.Vector3();
function clearCamera(position,subject){
 if(surface.active){if(!surface.body?.solid)return;position.y=Math.max(position.y,orbitGround(position.x,position.z));
  for(const box of surface.collisions?.query(position.x-.6,position.z-.6,position.x+.6,position.z+.6)||[])if(position.y>box.min.y-.6&&position.y<box.max.y+.6)position.y=box.max.y+.7;
 }else for(const body of flight.bodies){if(body.system!==flight.system||!body.mesh?.visible||!body.solid&&!/GIANT|STAR|BLACK HOLE/.test(body.type))continue;const center=cameraBodyCenter.subVectors(body.pos,flight.pos),delta=cameraBodyDelta.subVectors(position,center),radius=body.mesh.userData.visualRadius||body.r;if(delta.lengthSq()<(radius+.7)**2){if(delta.lengthSq()<1e-8)delta.copy(subject).sub(center);if(delta.lengthSq()<1e-8)delta.set(0,1,0);position.copy(center).add(delta.normalize().multiplyScalar(radius+.7))}}
}
function applyShipCamera(dt){
 camera.userData.cockpit=cockpit&&!crew.onFoot&&!explorer.enabled;camera.userData.cinematic=shipCameras.mode==='flyby'&&!crew.onFoot&&!explorer.enabled&&!flight.nav;
 if(crew.onFoot||explorer.enabled||flight.nav?.kind==='warp'){shipCameras.valid=false;return}
 if(cockpit){cockpitLook.apply(camera);shipCameras.valid=false;shipCameras.blend=0;return}
 shipCameraSubject(shipRig,cameraSubject);
 shipCameras.apply(camera,{dt,shipRadius:Math.max(shipRig.collision?.halfWing||4,Math.abs(shipRig.collision?.nose||0),Math.abs(shipRig.collision?.tail||0)),subject:cameraSubject,origin:surface.active?V():flight.pos,velocity:surface.active?surface.vel:flight.vel,forward:V(0,0,-1).applyQuaternion(flight.q),context:surface.active?surface.body:flight.system,clear:shipCameras.mode==='flyby'?clearCamera:null});if(shipCameras.mode==='orbit'){camera.up.copy(cameraUp);camera.lookAt(cameraSubject)}
}

function zoomOrbit(delta){if(shipCameras.mode==='flyby')return shipCameras.zoom(delta);orbitDistance=clamp(orbitDistance*Math.exp(delta*.0018),ORBIT_MIN,ORBIT_MAX)}
$('orbitZoomIn').onclick=()=>zoomOrbit(-120);$('orbitZoomOut').onclick=()=>zoomOrbit(120);
const pinchPointers=new Map();let pinching=false;
canvas.addEventListener('pointerdown',e=>{if(!(stableCamera||shipCameras.mode==='flyby')||crew.onFoot||explorer.enabled||isBlocked())return;pinchPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinchPointers.size===2){pinching=true;drag=null}});
canvas.addEventListener('pointermove',e=>{const p=pinchPointers.get(e.pointerId);if(!p)return;if(pinchPointers.size===2){const other=[...pinchPointers.entries()].find(([id])=>id!==e.pointerId)[1];zoomOrbit((Math.hypot(p.x-other.x,p.y-other.y)-Math.hypot(e.clientX-other.x,e.clientY-other.y))*3);drag=null}p.x=e.clientX;p.y=e.clientY});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{pinchPointers.delete(e.pointerId);if(pinching){drag=null;if(pinchPointers.size===1){const [id,p]=pinchPointers.entries().next().value;drag={button:0,id,x:p.x,y:p.y,startX:p.x,startY:p.y};pinching=false}}if(!pinchPointers.size)pinching=false});

addEventListener('blur',()=>{drag=null;pinchPointers.clear();pinching=false});
prospecting.onMine=id=>{if(!crew.onFoot||isBlocked())return;if(economy.toolKind==='pickaxe')mineMineral(id);else toast('Hold your pickaxe to mine')};prospecting.onTrade=openTrade;$('tradeBtn').onclick=openTrade;$('mineBtn').onclick=()=>mineMineral();$('sfxCheck').checked=sfx.enabled;$('sfxCheck').onchange=e=>{sfx.enabled=e.target.checked;if(!sfx.enabled)sfx.stop();sfx.refresh();sfx.save()};$('sfxVolume').value=sfx.volume;$('sfxVolume').oninput=e=>{sfx.volume=+e.target.value;sfx.refresh();sfx.save()};
installAudioSettings(sfx);
document.addEventListener('pointerdown',()=>sfx.unlock(),{once:true});document.addEventListener('keydown',()=>sfx.unlock(),{once:true});document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)sfx.play('ui')});addEventListener('tzg-sound',e=>{if(e.detail==='received')sfx.play('received')});
updateEconomyHUD();if(surface.active)prospecting.sync();

$('closeInventory').onclick=()=>{closeDialog($('inventoryDialog'));writeUI($('inventoryBtn'),'Open Inventory')};

// Details open from a fixed edge dock; saved free-floating positions apply only in layout mode.
const dockPanels={targetDock:'targetPanel',statsDock:'shipPanel',cameraDock:'exploreControls',moreDock:'exploreRail'};
function closeHudPanels(){for(const id of [...Object.values(dockPanels),'missionPanel','shipStatusPanel','flightMode'])$(id).classList.remove('hudOpen');for(const id of Object.keys(dockPanels))$(id).setAttribute('aria-expanded','false')}
for(const [button,panel]of Object.entries(dockPanels))$(button).onclick=()=>{if(homeExperiment)homeExperiment.closeMore();else $('utilityMenu').hidden=true;const showing=$(panel).classList.contains('hudOpen');closeHudPanels();if(!showing){$(panel).hidden=false;$(panel).classList.add('hudOpen');$(button).setAttribute('aria-expanded','true')}};
document.body.classList.add('compactHUD');closeHudPanels();

$('hudAssist').onclick=()=> $('assistBtn').click();$('hudGear').onclick=()=> $('gearBtn').click();$('hudAlign').onclick=()=> $('alignBtn').click();

// State-specific reference controls: drag is the sole touch camera control.
$('menuBtn').onclick=()=>{if(homeExperiment){homeExperiment.toggleMore();return}const shown=$('utilityMenu').hidden;$('utilityMenu').hidden=!shown;$('menuBtn').setAttribute('aria-expanded',String(shown))};
$('jumpCancel').onclick=stop;$('gaugeWarpBtn').onclick=()=>navigate('warp');$('refreshGame').onclick=async()=>{save();if(cloudAccounts)try{await playerAccount?.cloud?.flush()}catch{return false}location.reload()};
$('flightCamera').onclick=()=> $('cameraBtn').click();$('flightAtlas').onclick=()=>open('mapDialog');
for(const [id,axis,value]of [['rollLeft','roll',1],['rollRight','roll',-1],['climbPad','pitch',-1],['descendPad','pitch',1],['strafeLeft','yaw',1],['strafeRight','yaw',-1]])held(id,v=>pad[axis]=v?value:0,{allowTemporal:axis==='roll'});
for(const [id,sign]of [['forwardPad',1],['reversePad',-1]]){held(id,v=>{pad.z=v?sign:0;if(v&&!explorer.enabled){setSpeedCommand(flight,(flight.cruiseSpeed||0)+sign*(surface.active?5:2),surface.active)}});$(id).onclick=e=>{if(e?.detail>0||isBlocked()||explorer.enabled)return;setSpeedCommand(flight,(flight.cruiseSpeed||0)+sign*(surface.active?5:2),surface.active)}}
held('brakePad',v=>{if(surface.active)return;keys.PadBrake=v;if(v){flight.cruiseSpeed=0;flight.speedCapHeld=0;flight.throttle=0;flight.vel.set(0,0,0);surface.vel.set(0,0,0)}});$('brakePad').onclick=()=>{if(surface.active)return;flight.cruiseSpeed=0;flight.speedCapHeld=0;flight.throttle=0;flight.vel.set(0,0,0);surface.vel.set(0,0,0)};
$('boostBtn').replaceChildren();const boostIcon=document.createElement('img');boostIcon.src='icons/rocket_launch.svg?v=14';boostIcon.className='uiIcon';boostIcon.alt='';$('boostBtn').append(boostIcon);$('boostBtn').setAttribute('aria-label','Toggle boost');
updateSurfaceControls();

const launchIcon=$('surfaceLaunchBtn').querySelector('.uiIcon');if(launchIcon)launchIcon.src='icons/rocket_launch.svg?v=14';$('mapBtn').setAttribute('aria-label','Universe');

if(document.fonts?.ready)document.fonts.ready.then(()=>{if(surface.active)surfaceView.build()});

installControlSizes(document);

function updateSky(){const p=skyProfile(flight.system);if(activeSkyKey===p.key&&sky?.material.map)return;activeSkyKey=p.key;const old=alternateSky;alternateSky=p.kind==='photo'?null:illustratedGalaxySky(p);const map=alternateSky||milkyMap;if(map){if(sky){sky.material.map=map;sky.material.needsUpdate=true}surfaceView.setSky(map);renderer.skyImage=map.image}if(old)old.dispose()}
for(const system of [...new Set(bodies.map(b=>b.system))])if(![...$('systemFilter').children].some(o=>o.value===system)){const option=document.createElement('option');option.value=system;option.textContent=system.replace('Galaxy:','Galaxy · ');$('systemFilter').append(option)}
$('atlasFit').onclick=()=>systemAtlas.fit(true);$('atlasFocus').onclick=()=>systemAtlas.focus(selected);$('atlasPan').onclick=()=>{systemAtlas.pan=!systemAtlas.pan;$('atlasPan').setAttribute('aria-pressed',String(systemAtlas.pan))};$('atlasZoomIn').onclick=()=>{systemAtlas.zoom(-180);drawAtlas()};$('atlasZoomOut').onclick=()=>{systemAtlas.zoom(180);drawAtlas()};
$('freeSpeed').oninput=e=>{explorer.exponent=+e.target.value;syncExplorer()};
$('graphicsPreset').onchange=e=>{if(!GRAPHICS_MODES.includes(e.target.value))return;graphics=e.target.value;applyGraphics();save()};
$('graphicsSlider').oninput=e=>{graphics=GRAPHICS_MODES[clamp(Math.round(+e.target.value),0,GRAPHICS_MODES.length-1)];applyGraphics();save()};
$('resumeGame').onclick=()=>{paused=false;closeDialog($('settingsDialog'));clock.getDelta()};$('settingsHomePage').onclick=async()=>{closeDialog($('settingsDialog'),true);if(multiplayer?.entered)return multiplayer.returnHome();if(!homeExperiment||homeExperiment.active||homeExperiment.busy)return;closeGameMenus();paused=true;try{await homeExperiment.open()}finally{paused=false}};const leaveStatus=$('leaveStatus');
installLeaveGame($('leaveGame'),{
 save,
 flush:async()=>{if(playerAccount?.ready&&!playerAccount.guest)await playerAccount.cloud?.flush()},
 onLeave:()=>{multiplayer?.disconnect();closeDialog($('settingsDialog'),true);clearInputs();started=false;paused=false},
 notify:message=>{leaveStatus.textContent=message;leaveStatus.hidden=false}
});
$('leaveGame').addEventListener('click',()=>{leaveStatus.hidden=true},true);

$('utilityMenu').addEventListener('click',e=>{if(e.target.closest('button')){if(homeExperiment)homeExperiment.closeMore();else{$('utilityMenu').hidden=true;$('menuBtn').setAttribute('aria-expanded','false')}}});

for(const [id,label] of Object.entries({helpBtn:'Help',hudBtn:'HUD panels',layoutBtn:'Move UI',pauseBtn:'Pause / resume'})){const b=$(id);b.dataset.menuLabel=label;b.setAttribute('aria-label',label)}

function updateEarthReadout(){const state=surface.earthEnvironment;$('earthWeather').hidden=!surface.active||surface.body?.name!=='Earth'||!state;if(state){const text=state.clock+' · '+earthBiome((crew.onFoot?crew.pos:surface.pos).x,(crew.onFoot?crew.pos:surface.pos).z).name+' · '+biomeWeather(state,(crew.onFoot?crew.pos:surface.pos).x,(crew.onFoot?crew.pos:surface.pos).z).name+(state.day<.2?' · Night':state.day<.75?' · Twilight':' · Day');writeUI($('earthWeather'),text);}}
const earthEnv=surfaceView.environment;$('earthCycle').checked=earthEnv.running;$('earthTime').value=earthEnv.hour;syncRangeFill($('earthTime'));$('earthTimeValue').textContent=earthEnv.sample().clock;$('earthWeatherMode').value=earthEnv.weather;
$('earthCycle').onchange=e=>{earthEnv.running=e.target.checked;save()};$('earthTime').oninput=e=>{earthEnv.hour=Number(e.target.value);syncRangeFill(e.target);$('earthTimeValue').textContent=earthEnv.sample().clock;save()};$('earthWeatherMode').onchange=e=>{earthEnv.weather=e.target.value;save()};

$('earthDayMinutes').value=earthEnv.dayMinutes;$('earthDayMinutes').onchange=e=>{earthEnv.dayMinutes=clamp(Number(e.target.value)||10,1,240);e.target.value=earthEnv.dayMinutes;save()};$('shipMaxSpeed').value=flight.maxSpeedC;$('shipMaxSpeedValue').textContent=flight.maxSpeedC+' c';$('shipMaxSpeed').oninput=e=>{flight.maxSpeedC=clamp(Number(e.target.value)||50,1,50);$('shipMaxSpeedValue').textContent=flight.maxSpeedC+' c';save()};


const terrainAnimationLabels={
 loading:'Terrain Loading Animation',
 fade:'Terrain Fade Effect',
 unloading:'Terrain Unloading Animation',
 trees:'Tree LOD Transition Animation'
};
const terrainSettings=$('terrainSize').closest('.settingsSection');
for(const [option,title] of Object.entries(terrainAnimationLabels)){
 const label=document.createElement('label'),toggle=document.createElement('input');
 toggle.type='checkbox';toggle.id='terrainAnimation-'+option;toggle.setAttribute('role','switch');
 toggle.checked=surfaceStream.animations[option];
 toggle.onchange=()=>surfaceStream.setAnimation(option,toggle.checked);
 label.append(title,toggle);terrainSettings?.append(label);
}
$('terrainSize').value=surfaceStream.radius??(graphicsPolicy(graphics).terrainRadius);writeUI($('terrainSizeValue'),((2*Number($('terrainSize').value)+1)*96)+' m across');$('terrainSize').oninput=e=>{surfaceStream.setRadius(e.target.value);writeUI($('terrainSizeValue'),((2*surfaceStream.radius+1)*96)+' m across');save()};

$('planetLabelsMode').value=planetLabelsMode;$('planetLabelsMode').onchange=e=>{planetLabelsMode=e.target.value==='overlap'?'overlap':'collision';save();updateObjectLabels()};

resetTouchButtons=installTouchButtons(document,window);


function applyEventWarp(bodyId){if(proto?.transit)return false;let body=bodies.find(b=>b.id===bodyId);if(!body&&bodyId!=='Temporal Exit')return false;if(experimental?.isolated){experimental.command('return');if(experimental.isolated)return false}cancelWarpConfirmation();routeActive=false;explorer.cancelOrbit();explorer.enabled=false;crew.reset();if(surface.active){const old=surface.body;flight.pos.copy(old.pos).addScaledVector(surface.normal,old.r+Math.max(1000,old.r*3));surface.body=null;surface.vel.set(0,0,0);prospecting.layer.hidden=true;forestry.label.hidden=true;terrain.clear();scene.add(ship)}if(!!body?.proto!==!!proto?.past)return proto.travelToEra(!!body?.proto,()=>applyEventWarp(bodyId));if(!body)return false;flight.cancel();flight.landed=null;flight.gear=false;flight.vel.set(0,0,0);flight.cruiseSpeed=0;flight.throttle=0;resetWarpCamera();const end=safeArrival(body,flight.pos,bodies,Math.max(100,body.r));flight.nav={kind:'warp',b:body,mode:'warp',elapsed:0,duration:10,start:flight.pos.clone(),end,phase:false,transitQ:flight.q.clone(),sourceSystem:flight.system};setTarget(body,true);clearInputs();updateSurfaceControls();return true}
function debugSnapshot(){if(experimental?.isolated)return experimental.status();return ['Renderer: '+(compatibility?'Compatibility':'WebGL')+' · '+graphics,'Location: '+(surface.active?surface.body.name:flight.system)+' · '+(surface.active?surface.phase:'space'),'Position: '+(surface.active?surface.pos:flight.pos).toArray().map(n=>n.toFixed(1)).join(', '),'Speed: '+(flight.cruiseSpeed||0).toFixed(1),'Currency: '+economy.fp+' FP · '+economy.rc+' RC','Inventory stacks: '+economy.inventory.size+' · Placed blocks: '+economy.placements.length,'Frame rate: '+fpsAverage.toFixed(1)+' FPS · Draw calls: '+(renderer.info?.render?.calls||0)+' · Triangles: '+(renderer.info?.render?.triangles||0),'Terrain chunks: '+surfaceStream.chunks.size+' · Ground rebuilds: '+groundWeather.rebuilds,'Precipitation: '+earthWeatherFX.rainDraws+' rain / '+earthWeatherFX.snowDraws+' snow','Foot surface: '+(crew.onFoot?groundWeather.materialAt(crew.pos):'aboard'),'Camera: '+(stableCamera?'Orbit':cockpit?'Cockpit':crew.onFoot?'First person':'Chase'),'Biome: '+(surface.body?.name==='Earth'?earthBiome(camera.position.x,camera.position.z).name:'—')].join('\n')}
function executeDebugCommand(command){if(proto?.engaged&&command.kind==='experimental')throw Error('Return through the wormhole before entering another experiment.');if(proto?.past&&command.kind==='teleport')throw Error('Use Proto destinations or the return wormhole.');if(command.kind==='experimental')return experimental.command(command.action);if(experimental?.isolated){if(['help','status','position','performance','locate'].includes(command.kind))return experimental.status();if(command.kind==='camera'){experimental.runtime?.setMode(command.value);return 'Experimental camera: '+command.value}throw Error('Return to the previous system before using normal gameplay commands.');}if(command.kind==='help')return 'give/set currency FP|RC amount · give item item-id amount · teleport Body · weather Rain · time 12 · daycycle off · biome forest · camera orbit · graphics low · speed 100 · position · performance · locate · status · stop · save';if(['status','position','performance'].includes(command.kind))return debugSnapshot();if(command.kind==='locate')return surface.active?'Ship: '+surface.pos.toArray().map(n=>n.toFixed(1)).join(', ')+' · '+crew.distance.toFixed(1)+' m away':'Ship is the space-camera subject.';if(command.kind==='weather'){surfaceView.environment.restore({weather:command.name});$('earthWeatherMode').value=command.name;save();return 'Global weather: '+command.name+' · local rain/snow follows biome.'}if(command.kind==='time'){surfaceView.environment.hour=command.value%24;save();return 'Earth time: '+command.value.toFixed(2)}if(command.kind==='daycycle'){surfaceView.environment.running=command.value==='on';save();return 'Day cycle '+command.value}if(command.kind==='speed'){flight.maxSpeedC=Math.min(50,command.value);$('shipMaxSpeed').value=flight.maxSpeedC;$('shipMaxSpeedValue').textContent=flight.maxSpeedC+' c';save();return 'Maximum speed: '+flight.maxSpeedC+' c'}if(command.kind==='graphics'){graphics=GRAPHICS_MODES.find(mode=>mode.toLowerCase()===command.value)||'Medium';applyGraphics();save();return 'Graphics: '+graphics}if(command.kind==='camera'){if(flight.nav?.kind==='warp')throw Error('Camera mode locked during warp');if(crew.onFoot||explorer.enabled)throw Error('Enter spacecraft mode first.');selectShipCamera(command.value);return 'Camera: '+command.value}if(command.kind==='biome'){if(surface.body?.name!=='Earth')throw Error('Teleport to Earth first.');if(!crew.onFoot){if(!surface.onGround)throw Error('Land before visiting a biome.');toggleCrew()}const destination=biomeDestination(command.value);if(!destination)throw Error('Biome unavailable.');crew.inCave=false;crew.pos.set(destination.x,0,destination.z);crew.pos.y=crew.ground();crew.velocityY=0;save();return 'Entered '+earthBiome(destination.x,destination.z).name} if(command.kind==='stop'){stop();return 'Ship stopped.'}if(command.kind==='save'){save();return 'Flight saved on this device.'}if(command.kind==='currency'){const next=command.operation==='set'?command.amount:economy[command.currency]+command.amount;if(!Number.isSafeInteger(next)||next>1e12)throw Error('Currency limit exceeded.');economy[command.currency]=next;economy.changed();persistEconomy();updateEconomyHUD();return command.currency.toUpperCase()+' balance: '+next}if(command.kind==='item'){const definition=economy.definition(command.item);if(!definition)throw Error('Unknown item ID.');if(economy.count(command.item)+command.amount>100000)throw Error('Item stack limit exceeded.');economy.add(command.item,command.amount);economy.changed();persistEconomy();inventoryUI?.render(true);return 'Added '+command.amount+' × '+definition.name}if(command.kind==='teleport'){const body=bodies.find(b=>b.name.toLowerCase()===command.body.toLowerCase());if(!body||!body.solid&&!/GAS GIANT|ICE GIANT/.test(body.type))throw Error('Choose a solid planet, moon, or gas giant.');if(!stellar.debugTravel(body.id,debugMenu.authorization?.token))throw Error('Flight server unavailable.');return 'Requesting travel to '+body.name}throw Error('Unknown command.')}
function prepareShipHit(){
 if(sfx.enabled&&sfx.context)sfx.buffer('shipDestruction').catch(()=>{});
}
function destroyShip(reason){
 if(!debugMenu?.active||shipLoss||accountLocked||!started||homeExperiment?.active||webglLost||
    experimental?.isolated||proto?.engaged||flight.nav?.kind==='warp'||experimentalWarpActive||crew.onFoot){
  toast('Board your ship in normal flight or on the launch pad first.');return;
 }
 if(multiplayer?.entered){
  if(!multiplayer.requestShipLoss(debugMenu.authorization?.token))toast('Developer access or multiplayer server unavailable.');
  return;
 }
 if(!stellar.test(debugMenu.authorization?.token))toast('Developer access or flight server unavailable.');
}
function recoverShip(){
 if(proto?.engaged)proto.abort();
 bodyTransition.dispose();
 respawnAtEarth(flight,surface,earth,(body,spawn)=>enterSurface(body,spawn,true));syncThrottle();resetFrameTiming();save();
}
function startShipLoss(reason,net,loss){
 const impactAt=performance.now();
 let nextRetry=impactAt+500;
 bodyTransition.dispose();notice.hide();
 // Decode during the breakup so the pilot's second cue can start on the text reveal.
 if(sfx.enabled&&sfx.context)sfx.buffer('shipLossImpact').catch(()=>{});
 debugMenu.close();
 resetLifecycleInput(false);document.exitPointerLock?.();
 routeActive=false;routeDelay=0;explorer.cancelOrbit();flight.cancel();
 flight.vel.set(0,0,0);surface.vel.set(0,0,0);flight.throttle=flight.cruiseSpeed=0;
 shipBoost.active=shipBoost.selected=boostSelected=false;
 syncThrottle();
 const lock=new AbortController();
 for(const event of ['keydown','keyup','pointerdown','pointermove','pointerup','touchstart','touchmove','click','wheel']){
  window.addEventListener(event,e=>{e.preventDefault();e.stopImmediatePropagation()},{capture:true,passive:false,signal:lock.signal});
 }
 const finish=()=>{
  lock.abort();shipLoss=null;resetLifecycleInput(!document.hidden);resetFrameTiming();
 };
 try{
  shipLoss=beginDestruction({rig:shipRig,camera,reason,finish,playHit:()=>sfx.play('shipDestruction'),
   playReveal:()=>sfx.play('shipLossImpact'),
   draw:eye=>effects.render(surface.active?surfaceView.scene:scene,eye,graphics,{surface:surface.active}),
   serverTimeLeft:()=>{
    loss??=net.shipLoss;
    if(!loss){
     if(performance.now()>nextRetry){stellar.contact();nextRetry=performance.now()+750}
     return Math.max(1,5300-(performance.now()-impactAt));
    }
    if(net.shipLoss?.ready&&!Number.isFinite(loss.respawnAt))return 0;
    const left=loss.respawnAt-Date.now()-net.serverOffset;
    // Remain in the recovery screen until the server has placed us on Earth.
    if(net.shipLoss?.id!==loss.id||!net.shipLoss.ready)return Math.max(1,left);
    return left;
   },
   respawn:()=>{
    recoverShip();
    if(loss)recoveredLoss=loss.id;
   }
  });
  shipLoss.frame();
 }catch(error){if(shipLoss)shipLoss.close();else finish();throw error}

}
debugMenu=new DebugMenu({performanceChange,destroyShip:()=>destroyShip('Developer Test'),authorization:cloudAccounts?new SupabaseDebugService(supabaseConfig):null,closeSettings:()=>{closeDialog($('settingsDialog'));closeDialog($('accountDialog'))},clearInputs,eventContext:()=>({user:playerAccount?.user?.id,visitor:playerAccount?.activity?.visitor}),snapshot:()=>debugSnapshot()+'\n\nLifecycle recovery\n'+JSON.stringify({...lifecycle.diagnostics(),webglLost,phase:homeExperiment?.active?'home':proto?.transit||flight.nav?.kind==='warp'?'warp':crew.onFoot?'on foot':started?'flight':'loading'},null,2),execute:executeDebugCommand});
$('debugDeveloperTab').addEventListener('click',prepareShipHit);

function updateMovementSound(dt){if(!crew.onFoot){wasWalkingAirborne=false;return}const airborne=crew.pos.y>crew.ground()+.05;stepAt-=dt;if(airborne&&!wasWalkingAirborne){const from=crew.pos.clone();from.y=crew.ground();lastFootMaterial=groundWeather.materialAt(from);sfx.movement(lastFootMaterial,'jump')}if(!airborne&&(wasWalkingAirborne||crew.moving&&stepAt<=0)){lastFootMaterial=groundWeather.materialAt(crew.pos);if(wasWalkingAirborne)sfx.movement(lastFootMaterial,'land');else sfx.movement(lastFootMaterial);stepAt=flight.input.boost?.23:.4}wasWalkingAirborne=airborne}
function saveVisualSettings(){try{localStorage.setItem('zero-gravity-visual-settings',JSON.stringify({globalShadow}))}catch{}}
$('globalShadow').checked=globalShadow;$('globalShadow').onchange=e=>{globalShadow=e.target.checked;globalShadows.set(globalShadow&&!pausedTest('shadows'),graphics,touch);saveVisualSettings()};

if(cloudAccounts){
 playerAccount=new PlayerAccount({config:supabaseConfig,notify:toast,onEventWarp:applyEventWarp,applyReward:(fp,rc,items=[])=>{economy.fp+=fp;economy.rc+=rc;for(const item of items)economy.add(item.type,item.qty);updateEconomyHUD();inventoryUI?.render(true)},onGuestEntry:returnGuestToHome,onGuestStart:()=>{flightOwner=null;unlockedSystems=[];flightRestored=true;crew.inCave=false;crew.onFoot=false;surface.enter(earth,true);flight.system=earth.system;setTarget(earth,true)},onMemberStart:()=>{crew.inCave=false;crew.onFoot=false;surface.enter(earth,true);},progressSnapshot:()=>[...economy.visited],clearControls:clearInputs,resumeLandscape:landscape,snapshot:()=>cloudInventory(economy),hydrate:async(state,uid)=>{training?.reset();const localTraining=uid?null:guestState();if(localTraining?.save)state=localTraining.step<64?localTraining.save:{fp:localTraining.save.fp,rc:localTraining.save.rc,inventory:localTraining.save.inventory};const changeFlight=!!uid&&flightOwner!==uid;if(changeFlight)flightRestored=false;unlockedSystems=localTraining?.proxima?['Proxima']:[];if(playerAccount)playerAccount.pricingVersion=0;if(uid){try{const unlockState=await playerAccount.rpc('tzg_system_unlock_state');unlockedSystems=migrateSystems(unlockState.systems||[]);playerAccount.pricingVersion=unlockState.pricingVersion}catch(e){toast('System unlocks are temporarily unavailable. Your inventory and currencies are kept.')}}let world=uid?{}:state;if(uid)try{world=JSON.parse(localStorage.getItem('tzg-world-'+uid))||{}}catch{}if(state.inventory?.some(row=>row.body?.startsWith('Proto '))&&!bodies.some(body=>body.proto&&body.solid))installProtoBodies(createProtoBodies(bodies));const onChange=economy.onChange,onBlast=economy.onBlast,onFuseTick=economy.onFuseTick;Object.assign(economy,new Economy(bodies,{...world,fp:state.fp,rc:state.rc,inventory:state.inventory}),{onChange,onBlast,onFuseTick});soundState={fp:economy.fp,rc:economy.rc,items:new Map([...economy.inventory].map(([key,row])=>[key,row.qty]))};inventoryUI?.render(true);if(uid){if(changeFlight){resetAccountFlight();load();}flightOwner=uid;flightRestored=true;setTarget(target,true);updateSurfaceControls();syncExplorer();camQ.copy(flight.q)}updateEconomyHUD()},block:value=>{const continued=accountLocked&&!value;accountLocked=value;if(value){clearInputs();$('terrainWelcome')?.close()}else if(continued&&homeExperiment?.active)showTerrainWelcome(playerAccount,homeExperiment);else if(continued&&!playerAccount?.guestEntryPending&&homeExperiment&&$('boot').classList.contains('hidden'))void $('launchBtn').onclick()},onLogout:async()=>{training?.reset();save();debugMenu.active=false;await debugMenu.api('logout',{}).catch(()=>{})}});
 const achievements=new Achievements({account:playerAccount,sound:sfx});
 achievementTracking=new AchievementTracking({account:playerAccount,achievements,economy,flight,surface,crew,shipBoost,context:()=>({experimental:!!experimental?.isolated,debug:!!(debugMenu?.active&&!debugMenu.root.hidden),free:!!explorer.enabled,paused:!started||paused||accountLocked||webglLost||layoutMode||!!document.querySelector('#settingsDialog[open]')})});

 let trainingReady=false
 training=installTraining({
  crew,surface,flight,economy,lift:miningLift,scene:surfaceView.scene,building,camera,bodies,touch,trader:TRADER,tradeLabel:()=>prospecting.tradeLabel,
  mapLoading:()=>!!(systemAtlas.mapPending||systemAtlas.mapQueue?.length||systemAtlas.redrawQueued||
    $('mapDialog').getAnimations?.().some(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity)),
  distance:distanceText,notify:toast,account:()=>playerAccount,home:()=>homeExperiment,
  started:()=>started,blocked:()=>!trainingReady||accountLocked||!!shipLoss||bodyTransition.loading||webglLost||!!(surface.active&&surface.drift&&!surfaceStream.drift?.seated&&!homeExperiment?.active),
  language:()=>localization.language,target:()=>target,selected:()=>selected,pending:()=>pendingWarp?.body,
  owned:()=>unlockedSystems.includes('Proxima'),unlock:()=>{unlockedSystems=['Proxima']},
  cargo:id=>[...economy.inventory.values()].some(r=>r.body===id&&!economy.definition(r.type).kind&&r.qty>0),
  startEarth:()=>{flight.cancel();flight.system=earth.system;surface.enter(earth,true);crew.reset();setTarget(earth,true);updateSurfaceControls()},
  pose:()=>({surface:surface.serialize(),pos:flight.pos.toArray(),q:flight.q.toArray(),target:target.id}),
  restore:p=>{
   if(p.pos?.length!==3||!p.pos.every(Number.isFinite)||p.q?.length!==4||!p.q.every(Number.isFinite))return
   flight.cancel();flight.system='Sol';flight.pos.fromArray(p.pos);flight.q.fromArray(p.q).normalize()
   if(p.surface&&['Earth','Moon'].includes(p.surface.body))surface.restore(p.surface,bodies)
   else surface.body=null
   crew.reset();setTarget(bodies.find(b=>b.id===p.target&&['Earth','Moon'].includes(b.id))||earth,true)
   camQ.copy(flight.q);syncExplorer();updateSurfaceControls()
  }
 })
 const craftItem=economy.craft.bind(economy)
 economy.craft=(id,buy=false)=>{
  if(!training.canCraft(id,buy))return false
  const ok=craftItem(id,buy)
  if(ok&&!buy)training.event('craft',id)
  return ok
 }
 // Account events may fire before the home scene is mounted.
 await playerAccount.init();
 trainingReady=true;
}

installFlightAutosave({save,ready:()=>started&&!accountLocked&&(!cloudAccounts||!!playerAccount?.ready)});

// Schedule frames only after every state variable, handler and the ship are ready.
await shipRig.ready;warmShipHull(shipRig.model);shipFlightFX.bind();
document.addEventListener('pointerdown',()=>{
 if(!lifecycle.active())return;
 if(sfx.context?.state==='interrupted'||sfx.unlocked&&sfx.context?.state==='suspended')sfx.setActive(!pausedTest('audio'));
 if($('audioCheck').checked&&audio&&(audio.state==='interrupted'||audio.state==='suspended'))audio.resume().catch(()=>{});
},true);
lifecycle.frameLoop('gameplay',render,resetFrameTiming).start();

// Device UI preferences are independent of the flight/world save.
let deviceStorage;try{deviceStorage=localStorage}catch{deviceStorage={getItem(){return null},setItem(){throw Error('Device storage unavailable')}}}
$('adaptiveSpeed').checked=explorer.adaptive;$('adaptiveGraphics').checked=adaptiveResolution;

installMenuSizes(document);ensureTrailsControl(document).onchange=()=>{shipTrails=$('shipTrails').checked;if(!shipTrails){shipFlightFX.trails.visible=false;shipFlightFX.samples.length=0;shipFlightFX.geometry.setDrawRange(0,0)}};

surfaceStream.setGrassAmount($('grassAmount').value);$('terrainDecorations').onchange=()=>surfaceStream.setDecorations($('terrainDecorations').checked);$('grassAmount').oninput=()=>{surfaceStream.setGrassAmount($('grassAmount').value);$('grassAmountValue').textContent=surfaceStream.grassAmount+'%'};
restoringDevicePreferences=true;try{devicePreferences=installDeviceSettings(document,deviceStorage)}finally{restoringDevicePreferences=false}
const collisionToggle=$('shipCollision');
surface.shipCollision=collisionToggle.checked!==false;
collisionToggle.addEventListener('change',()=>{surface.shipCollision=collisionToggle.checked});
for(const[id,icon]of [['chatToggle','chat'],['friendsBtn','friends'],['accountBtn','account'],['mapBtn','globe'],['menuBtn','more'],['railSearch','search'],['selectTarget','globe'],['addStop','add-friend']]){const node=$(id);if(['chatToggle','friendsBtn','accountBtn','mapBtn','menuBtn'].includes(id)){node.querySelectorAll('.uiIcon,svg').forEach(n=>n.remove());if(id==='mapBtn')node.firstChild?.nodeType===3&&(node.firstChild.nodeValue='')}iconButton(node,icon)}
installMapSettings(document,key=>{if(['quality','body','bloom','orbit','atmospheres','moons'].includes(key))systemAtlas.gpu?.swap(systemAtlas.rows,systemAtlas.orbits);systemAtlas.distance=Math.min(systemAtlas.distance,mapSettings.maxZoom);systemAtlas.requestDraw()});const mapTitle=$('mapDialog').querySelector('h1');mapTitle.id='universeMapSettingsButton';mapTitle.setAttribute('role','button');mapTitle.tabIndex=0;mapTitle.setAttribute('aria-label','Universe Map settings');const openMapSettings=()=>{open('settingsDialog');$('settingsTab-quality')?.click();const section=$('universeMapSettings');section?.classList.remove('settingsCollapsed');section?.querySelector('.settingsSectionToggle')?.setAttribute('aria-expanded','true');section?.scrollIntoView?.({block:'start'});};mapTitle.onclick=openMapSettings;mapTitle.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openMapSettings()}};
installSettingsAppearance(document,{updateLogs,openSettings:()=>open('settingsDialog')});
const localization=installLocalization(document,{storage:deviceStorage});

for(const[id,label,src]of [['walkJump','Jump','jump'],['walkRun','Run','run']]){const button=$(id);button.replaceChildren();button.setAttribute('aria-label',label);button.title=label;const icon=document.createElement('img');icon.className='uiIcon';icon.src='./icons/ui/'+src+'.svg';icon.alt='';button.append(icon)}

let beginnerClock=0;
function updateBeginnerExperience(dt){if(proto?.engaged)return;if(!started||accountLocked||document.hidden)return;beginnerClock+=dt;if(beginnerClock<3)return;beginnerClock=0;const journey=playerAccount?.journey;if(surface.active){playerAccount?.rewards?.visit(surface.body,surface.onGround&&surface.phase==='parked');if(crew.onFoot)journey?.tip('mining','Equip Pickaxe and move within 6 m of a mineral to mine.');}else{const near=flight.nearest();if(near&&near.system===flight.system&&flight.pos.distanceTo(near.pos)<near.r*3+1000)playerAccount?.rewards?.visit(near);journey?.tip('space','Use Universe to choose a world. Warp costs FP and RC; Earth return is free.');}}

// The public catalog, flight/surface engines and world generators remain unchanged.
function syncMainActionSizes(){const party=$('friendsBtn');if(!party?.offsetWidth)return;document.documentElement.style.setProperty('--party-button-width',party.offsetWidth+'px');document.documentElement.style.setProperty('--party-button-height',party.offsetHeight+'px');document.documentElement.style.setProperty('--main-icon-size',Math.max(26,Math.min(34,Math.min(party.offsetWidth,party.offsetHeight)*.72))+'px')}
if(typeof ResizeObserver==='function')new ResizeObserver(syncMainActionSizes).observe($('friendsBtn'));requestAnimationFrame(syncMainActionSizes);addEventListener('resize',syncMainActionSizes);
experimental=new ExperimentalController({canvas:$('space'),authorized:()=>!!debugMenu?.active&&(!debugMenu.authorization?.expires||Date.now()<debugMenu.authorization.expires),authorize:()=>debugMenu.api('command',{command:'experimental heartbeat'}),ensure:()=>{if(!started)throw Error('Press Play before entering the experimental scene.');if(compatibility)throw Error('The spherical experiment requires WebGL; original compatibility gameplay remains available.');if(flight.nav?.kind==='warp')throw Error('Finish the current warp first.');closeDialog($('mapDialog'));},capture:()=>({system:flight.system,pos:flight.pos.clone(),velocity:flight.vel.clone(),q:flight.q.clone(),mode:shipCameras.mode,target,camQ:camQ.clone(),throttle:flight.throttle,gear:flight.gear,assist:flight.assist,cruiseSpeed:flight.cruiseSpeed}),restore:state=>{flight.system=state.system;flight.pos.copy(state.pos);flight.vel.copy(state.velocity);flight.q.copy(state.q);flight.throttle=state.throttle;flight.gear=state.gear;flight.assist=state.assist;flight.cruiseSpeed=state.cruiseSpeed;camQ.copy(state.camQ);setTarget(state.target,true);clock.getDelta();accumulator=0;updateSurfaceControls();syncExplorer();syncThrottle();updateHUD();toast('Previous system and location restored. Experimental travel cost 0 FP / 0 RC.');},clear:clearInputs,notify:toast,blocked:()=>isBlocked()||!!debugMenu?.typing(),sensitivity:()=>flight.sensitivity,input:()=>({keys,move,look,pad,rotationSpeed:flight.rotationSpeed}),settings:()=>open('settingsDialog'),runtime:{renderer,effects,onFootCamera,departure:()=>effects.render(surface.active?surfaceView.scene:scene,camera,graphics),sound:sfx,sky:()=>milkyMap,quality:()=>graphics,mobile:touch}});



installUpdateIcons();

for(const id of ['settingsDialog','accountDialog'])$(id).addEventListener('cancel',e=>{e.preventDefault();closeDialog($(id))});

const shipPowerActions=document.createElement('div');shipPowerActions.id='shipPowerActions';shipPowerActions.setAttribute('aria-label','Warp and boost');shipPowerActions.append($('gaugeWarpBtn'),$('boostBtn'));$('flightRight').prepend(shipPowerActions);
const syncTitleButtonHeight=()=>{const h=$('brand').getBoundingClientRect().height;if(h)document.documentElement.style.setProperty('--title-button-height',h+'px')};if(typeof ResizeObserver==='function')new ResizeObserver(syncTitleButtonHeight).observe($('brand'));syncTitleButtonHeight();addEventListener('resize',syncTitleButtonHeight);

proto=new ProtoSystem({flight,surface,explorer,bodies,scene,ship,effects,mobile:touch,sound:sfx,
 trailTips:shipFlightFX.tips,trailColor:()=>warpShipMotion.material.userData.trailColor,showTrails:()=>shipTrails,onWarpStart:()=>setWarpControls(true),
 ensure:()=>{if(!started)throw Error('Press Play first.');if(compatibility)throw Error('Time travel requires the 3D renderer.');if(experimental?.isolated)throw Error('Return from the spherical experiment first.');if(flight.nav?.kind==='warp')throw Error('Finish the current warp first.');},
 install:installProtoBodies,
 capture:()=>({system:flight.system,pos:flight.pos.clone(),velocity:flight.vel.clone(),q:flight.q.clone(),target,mode:shipCameras.mode,gear:flight.gear,assist:flight.assist,throttle:flight.throttle,cruiseSpeed:flight.cruiseSpeed,surface:surface.serialize(),visited:new Set(visited)}),
 restore:state=>{crew.inCave=false;crew.onFoot=false;surface.body=null;flight.system=state.system;flight.pos.copy(state.pos);flight.vel.copy(state.velocity);flight.q.copy(state.q);flight.gear=state.gear;flight.assist=state.assist;flight.throttle=state.throttle;flight.cruiseSpeed=state.cruiseSpeed;visited=new Set(state.visited);if(state.surface)surface.restore(state.surface,bodies);setTarget(state.target,true);shipCameras.select(state.mode);},
 leaveSurface:()=>{crew.inCave=false;crew.onFoot=false;surface.body=null;surface.vel.set(0,0,0);flight.nav=null;flight.landed=null;routeActive=false;routeDelay=0;explorer.cancelOrbit();explorer.enabled=false;terrain.clear();closeDialog($('mapDialog'));},
 refresh:()=>{visited=new Set([...visited].filter(name=>!name.startsWith('Proto ')));shipCameras.valid=false;camQ.copy(flight.q);clock.getDelta();accumulator=0;clearInputs();updateSurfaceControls();syncExplorer();syncThrottle();updateHUD();},
 openMap:()=>open('mapDialog'),closeMap:()=>closeDialog($('mapDialog')),
 mapScope:past=>{if(!proto.normalOptions)proto.normalOptions=[...$('systemFilter').children].map(o=>o.cloneNode(true));$('systemFilter').replaceChildren();if(past){const o=document.createElement('option');o.value=PROTO_SYSTEM;o.textContent=PROTO_SYSTEM;$('systemFilter').append(o);}else for(const o of proto.normalOptions)$('systemFilter').append(o.cloneNode(true));document.querySelectorAll('[data-tab]').forEach(b=>b.hidden=past);tab=past?PROTO_SYSTEM:'Sol';$('systemFilter').value=tab;selected=past?bodies.find(b=>b.name==='Proto Earth'):earth;systemAtlas.protoMode=past;systemAtlas.system='';$('search').value='';renderCatalog.signature='';systemAtlas.setSystem(tab);},
 setTarget:body=>setTarget(body,true),target:()=>target,navigate:()=>navigate('warp'),clear:clearInputs,notify:toast,
 quality:()=>graphics,sky:()=>milkyMap,hideGlare:()=>{glare.canvas.hidden=true;}
});

function installProtoBodies(rows){for(const b of rows){b.mesh=makeWorld(b,b.type==='STAR'?starVisualRadius(b,rows):b.r);if(b.type==='ASTEROID'){b.mesh.geometry.dispose();b.mesh.geometry=new T.IcosahedronGeometry(b.r,1);const a=b.mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),f=.85+.15*Math.sin(x*3.1+y*5.7+z*2.9);a.setXYZ(i,x*f,y*f,z*f)}b.mesh.geometry.computeVertexNormals();}b.mesh.visible=false;scene.add(b.mesh);bodies.push(b);if(b.type==='STAR')effectStars.push(b);}}
proto.prepare();if(flight.system===PROTO_SYSTEM)proto.resume();
const versionLabel=document.createElement('small');versionLabel.id='runtimeVersions';document.body.append(versionLabel);installRuntimeVersions();
installUpdateCheck({playerName:()=>playerAccount?.profile?.display_name||(playerAccount?.guest?storedGuestName():''),refreshGame:()=>$('refreshGame').onclick()});
homeExperiment=new HomeExperiment({onPlay:enterGameplayFromHome,character:capsuleCharacter,shipRig,trailTips:shipFlightFX.tips,setTrailColor:color=>{shipFlightFX.setTrailColor(color);warpShipMotion.setColor(color)},account:()=>playerAccount,accountCustomization:cloudAccounts,economy,backgroundBody:()=>surface.active&&surface.body.solid?surface.body:earth,closeMenus:closeGameMenus,applyExposure:applySceneExposure,worldContext:()=>({renderer,effects,globalShadow,bodies,earth,surface,playerOnEarth:surface.active&&surface.body===earth,view:surfaceView,stream:surfaceStream,building,sky:milkyMap,quality:graphics,mobile:touch,compatibility,spaceExposure:explorer.exposure}),clearInputs,notify:toast,openInventory:()=>{inventoryUI.render();open('inventoryDialog')}});
installAnnouncementInbox({account:()=>playerAccount,open,close:closeDialog,visible:menuVisible,home:homeExperiment});


if(cloudAccounts){
 const rotation=new T.Quaternion(),axis=new T.Vector3(0,1,0);
 const localPose=()=>{
  const temporal=proto?.transit;
  const nav=flight.nav?.kind==='warp'?flight.nav:null;
  const warping=temporal||nav;
  const interstellar=nav&&nav.sourceSystem!==nav.b.system;
  const departure=temporal?.elapsed??(interstellar?nav.elapsed:Infinity);
  const portal=departure<3;
  const temporalExit=temporal&&temporal.elapsed>=3+TIME_TUNNEL_SECONDS;
  const stellarExit=interstellar&&nav.elapsed>=nav.duration-3;
  const arrival=temporalExit?(temporal.multiplayerArrival??=proto.arrivalPose):null;
  const exiting=temporalExit||stellarExit;
  const inTunnel=warping&&!portal&&!exiting&&(temporal||interstellar);
  const group=arrival?'space:'+arrival.system:inTunnel?'warp:'+flight.system:surface.active&&!warping?'body:'+surface.body.id:'space:'+flight.system;
  const warpFx=exiting?{kind:'exit',elapsed:temporalExit?(temporal.elapsed-3-TIME_TUNNEL_SECONDS)*.6:nav.elapsed-(nav.duration-3)}:
   portal?{kind:'portal',elapsed:departure}:nav&&!interstellar?{
    kind:'local',elapsed:nav.elapsed,start:nav.start.toArray(),end:nav.end.toArray(),duration:nav.duration
   }:undefined;
  const onFoot=!warping&&surface.active&&crew.onFoot;
  const airborne=onFoot&&crew.pos.y>crew.ground()+.06;
  const state=warping?'warp':onFoot?airborne?(crew.velocityY>0?'jump':'fall'):crew.moving?(crew.running||flight.input.boost?'run':'walk'):'idle':
   surface.active&&surface.phase==='descending'?'land':surface.active&&surface.launchElapsed!==null&&surface.phase==='flying'?'takeoff':
   shipBoost.active?'boost':surface.active&&surface.onGround?'idle':'fly';
  const engine=!onFoot&&(!!warping||(surface.active?surface.launched&&surface.vel.lengthSq()>.0001:flight.vel.lengthSq()>.000001));
  const position=arrival?.pos??(stellarExit?nav.end:portal&&interstellar?nav.start:onFoot?crew.pos:surface.active&&!warping?surface.pos:flight.pos);
  const q=arrival?.q??(stellarExit?(nav.multiplayerExitQ??=attitude(nav.end,nav.b.pos)):onFoot?rotation.setFromAxisAngle(axis,crew.facingYaw??crew.yaw??0):portal&&interstellar?nav.transitQ:flight.q);
  const mode=onFoot?'foot':'ship';
  const held=onFoot?(economy.held?.type??(economy.toolKind==='pickaxe'?'pickaxe':null)):null;
  const paint=multiplayerPaint(mode,{base:homeExperiment.color,face:homeExperiment.face,parts:onFoot?homeExperiment.characterPaint:homeExperiment.shipPaint});
  const parked=onFoot?[surface.pos.toArray(),flight.q.toArray(),multiplayerPaint('ship',{parts:homeExperiment.shipPaint})]:null;
  const mobileAgent=/Android|iPhone|iPad/i.test(navigator.userAgent);
  const tablet=/iPad/i.test(navigator.userAgent)||((mobileAgent||touch)&&Math.min(screen.width,screen.height)>=600);
  const device=tablet?'Tablet':mobileAgent||touch?'Mobile':'PC';
  return {group,pos:position.toArray(),q:q.toArray(),mode,state,engine,paint,parked,warpFx,held,trails:shipTrails,device,level:globalThis.tzgPlayerProgress?.level||1};
 };
 multiplayer=installMultiplayer({surface,home:homeExperiment,account:()=>playerAccount,bodies,pose:localPose,sky:()=>milkyMap,notify:toast,lifecycle,closeSettings:()=>closeDialog($('settingsDialog'),true),
  active:()=>!experimental?.isolated&&!proto?.transit,
  ready:async()=>{await shipRig.ready},
  enter:enterGameplayFromHome,
  leave:async()=>{save();started=false;closeGameMenus();paused=true;try{await homeExperiment.open()}finally{paused=false}},
  model:mode=>{
   const disposeModel=root=>root.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose()});
   if(mode==='foot'){
    const avatar=new CapsuleCharacter(),group=avatar.group;
    let paint,held,heldKind,heldObject,heldMesh;
    function clearHeld(){
     if(!heldObject)return;
     releaseResource(heldMesh);
     heldObject.removeFromParent();
     disposeModel(heldObject);
     heldObject=heldMesh=null;
    }
    function equipRemote(id){
     clearHeld();
     held=id;
     const def=economy.definition(id);
     heldKind=id==='pickaxe'?'pickaxe':def?.kind;
     if(heldKind==='pickaxe'){
      heldObject=makePickaxe(item=>{
       if(item!==heldObject){disposeModel(item);return}
       item.traverse(o=>{if(o.isMesh&&/head|socket/i.test(o.name))o.material.color.set(def?.color??'#97a6b1')});
      });
      heldObject.scale.setScalar(.72);
     }else if(heldKind==='shovel')heldObject=createShovel();
     else if(def){
      heldObject=new T.Group();
      if(!heldKind&&!['tree-log','snow-ball'].includes(id)){
       heldKind='resource';
       heldMesh=new T.Group();
       heldMesh.scale.setScalar(.3);
       showResource(heldMesh,id);
      }else{
       heldMesh=createHeldMesh(def);
       if(heldKind!=='saw')heldKind=id;
      }
      heldObject.add(heldMesh);
     }
     if(heldObject)group.add(heldObject);
    }
    group.userData.animate=(packet,now)=>{
     const key=JSON.stringify(packet.paint);if(paint!==key){paint=key;applyCharacterColor(avatar,packet.paint.base,packet.paint.parts);applyCharacterFace(avatar,packet.paint.face)}
     if(packet.held!==held)equipRemote(packet.held);
     avatar.update({feet:group.position,rotation:group.quaternion,time:now/1000,moving:['walk','run'].includes(packet.state),running:packet.state==='run',grounded:!['jump','fall'].includes(packet.state),vertical:packet.state==='jump'?1:-1,holding:!!heldObject,tool:heldKind});
     mountAtGrip(heldObject,avatar.rightGrip,heldKind,{mesh:heldMesh});
     group.userData.torchFlame=held==='torch'?heldMesh?.userData.flame:null;
    };
    group.userData.dispose=()=>{clearHeld();avatar.dispose()};return group;
   }
   const rig=makeShip();let lastPaint=null,paintSignature='',disposed=false;
   let trailFX,trailPaint,trailWarp,wreck,loaded=false;
   const clean=()=>disposeModel(rig.ship);
   rig.ship.userData.dispose=()=>{disposed=true;wreck?.dispose();trailFX?.disposeTrails();clean()};
   rig.ready.then(()=>{if(disposed){clean();return}loaded=true;if(lastPaint)applyShipPaint(rig,lastPaint)});
   rig.ship.userData.animate=(packet,now,{dt,origin,camera})=>{
    const key=JSON.stringify(packet.paint.parts);if(key!==paintSignature){paintSignature=key;lastPaint=packet.paint.parts;applyShipPaint(rig,lastPaint)}
    rig.model.rotation.x=packet.group.startsWith('body:')&&packet.state==='idle'?Math.PI/2:0;
    if(packet.loss){
     if(!wreck&&loaded){
      const gravity=packet.group.startsWith('body:')?mapGravity(surface.body):0;
      wreck=remoteBreakup(rig,glow,gravity);
      if(packet.age<.9){
       const distance=camera?.position.distanceTo(rig.ship.position)??0;
       sfx.start('shipDestruction',false,sfx.volume*.65/(1+distance/180));
      }
      trailFX?.disposeTrails();trailFX=null;
     }
     wreck?.update(packet.age);return;
    }
    if(wreck){wreck.dispose();wreck=null}
    const thrust=packet.engine??['fly','boost','takeoff','warp'].includes(packet.state);
    for(const flame of rig.flames){flame.visible=thrust;flame.scale.z=(packet.state==='warp'?3.8:packet.state==='boost'?1.9:1)+Math.sin(now*.018)*.14}
    const enabled=shipTrails&&packet.trails&&rig.ship.visible;
    if(enabled&&!trailFX)trailFX=new ShipFlightEffects(rig,null,{trailOnly:true});
    if(trailFX){
     const color=packet.paint.parts.trails;
     const signature=JSON.stringify(color);
     if(signature!==trailPaint){trailPaint=signature;trailFX.setTrailColor(color)}
     const warp=packet.warpFx?.kind;
     if(warp!==trailWarp){trailWarp=warp;trailFX.samples.length=0}
     trailFX.updateTrails(dt,now/1000,{origin,camera,quality:graphics,mobile:touch,eligible:enabled,target:thrust?1:0,boost:packet.state==='boost'||packet.state==='warp'});
    }
   };
   return rig.ship;
  }
 });
}
