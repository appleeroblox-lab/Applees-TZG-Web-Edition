import {signedAltitude,depthLimit} from './cave-layout.js';
import {paintAltitude} from './altitude-meter.js';
import {writeUI} from './localization.js?v=187';
import {canLandHere,GAS_SPEED_LIMIT} from './atmospheric-flight.js?v=168';
import {C_UNITS,DEFAULT_MAX_C,spaceCapC} from './speed-control.js?v=168';
import {formatSpeed} from './explorer.js?v=170';
// HUD widgets are stable across frames. Rebind a replaced widget after a layout rebuild.
const widgets=new Map();
export function hudNode(id){
 const prior=widgets.get(id);
 if(prior?.isConnected&&prior.ownerDocument===document&&prior.id===id)return prior;
 const node=document.getElementById(id);
 if(node)widgets.set(id,node);else widgets.delete(id);
 return node;
}
// Compare against the live DOM so a menu, locale or respawn can still override it.
export function hudSet(node,key,value){
 if(key==='hidden'||key==='disabled'||key==='checked')value=!!value;
 else value=String(value);
 if(node[key]!==value)node[key]=value;
}
export function hudClass(node,name,value){
 if(node.classList.contains(name)!==!!value)node.classList.toggle(name,!!value);
}
export function hudAttr(node,key,value){
 if(node.getAttribute(key)!==String(value))node.setAttribute(key,String(value));
}
function setText(node,value){if(node.textContent!==value)node.textContent=value}
export function updateReferenceHUD({surface,crew,flight,boostSelected,explorer,shipBoost}){
 const $=hudNode,active=surface.active,foot=crew.onFoot,free=!!explorer?.enabled,flying=!free&&!foot&&(!active||surface.launched),parked=active&&surface.phase==='parked';
 hudClass(document.body,'shipFlying',flying);hudClass(document.body,'onPad',parked&&!foot);hudClass(document.body,'launching',surface.phase==='countdown');
 hudSet($('inventoryBtn'),'hidden',!foot);writeUI($('inventoryBtn'),$('inventoryDialog').open?'Close Inventory':'Open Inventory');hudSet($('gearBar'),'hidden',!foot);hudSet($('lookStick'),'hidden',true);hudSet($('moveStick'),'hidden',!foot&&!free);hudSet($('freeCameraSpeed'),'hidden',!free);hudClass(document.body,'freeCamera',free);
 hudSet($('flightPad'),'hidden',!flying);hudSet($('flightRight'),'hidden',!flying);hudSet($('flightGauge'),'hidden',foot||(free&&flight.nav?.kind!=='warp'));hudSet($('gaugeWarpBtn'),'disabled',!!flight.nav);
 hudSet($('surfaceLaunchBtn'),'hidden',!parked||foot||free);hudSet($('surfaceLandBtn'),'hidden',!flying||!canLandHere(surface));hudSet($('surfaceAbortBtn'),'hidden',surface.phase!=='countdown'&&surface.phase!=='descending');
 hudSet($('exitShipBtn'),'hidden',!active||(foot?!crew.canBoard:!parked));hudSet($('mineBtn'),'hidden',!foot);
 writeUI($('locationCaption'),'🌍 Current Celestial Body 🌍');setText($('bodyName'),active?surface.body.name:flight.inHeatZone?'Heat Zone':'Deep Space');
 const temperature={Earth:15,Venus:464,Mars:-63,Moon:-20,Mercury:167,Io:-143,Europa:-160,Titan:-179,Ganymede:-163,Callisto:-139,Triton:-235,Pluto:-229}[surface.body?.name]??-270;
 setText($('temperatureValue'),temperature+'°C');hudSet($('tempNeedle').style,'left',Math.min(96,Math.max(2,(temperature+270)/734*100))+'%');
 const progress=globalThis.tzgPlayerProgress||{level:1,level_xp:0,required_xp:100};const xpText='Lv. '+progress.level+' · '+Number(progress.level_xp).toLocaleString()+' / '+(progress.required_xp??'MAX')+' XP';setText($('pilotStatus'),xpText);const fill=Math.min(100,progress.required_xp?progress.level_xp/progress.required_xp*100:100)+'%';if($('pilotStatus').style.getPropertyValue('--xp-fill')!==fill)$('pilotStatus').style.setProperty('--xp-fill',fill);
 const altitudeRow=$('altitudeValue').closest('.vitalRow');
 if(altitudeRow&&altitudeRow.hidden!==!active)altitudeRow.hidden=!active;
 const gas=active&&!surface.body.solid,alt=active?(gas?surface.coreDistance:signedAltitude(surface,crew)):0;setText($('altitudeValue'),active?(gas?'Core '+Math.round(alt)+' / '+surface.exitDistance+' m':Math.round(alt)+' / '+(alt<0?-depthLimit(surface.body):surface.exitHeight)+' m'):'SPACE ACCESS OPEN');if(active)paintAltitude($('altitudeProgress'),alt,gas?surface.exitDistance:surface.exitHeight,gas,depthLimit(surface.body));
 const speed=active?surface.vel.length():flight.vel.length();setText($('flightSpeedText'),active?Math.round(speed)+' m/s':formatSpeed(speed));const maxC=active?(flight.maxSpeedC||DEFAULT_MAX_C):spaceCapC(flight),ratio=gas?speed/GAS_SPEED_LIMIT:active?speed/(299792458*maxC):speed/(C_UNITS*maxC);hudSet($('flightSpeedFill').style,'width',Math.min(100,Math.max(0,ratio*100))+'%');setText($('flightSpeedMax'),gas?GAS_SPEED_LIMIT+' m/s':maxC<1?formatSpeed(maxC*C_UNITS):Number(maxC.toFixed(2))+'c');setText($('engineState'),parked?'Engine off':surface.phase==='countdown'?'Preparing ignition':boostSelected?(shipBoost?.active?'Boost active · 1.5×':'Boost armed · hold Thrust'):'Speed holds on release');
 hudSet($('boostBtn'),'hidden',active||foot||free);hudSet($('boostTimerTrack'),'hidden',active||foot||free||!shipBoost?.active);hudSet($('brakePad'),'hidden',active);hudSet($('gaugeWarpBtn'),'hidden',active||foot||free);hudAttr($('boostBtn'),'aria-pressed',String(boostSelected));hudClass($('boostBtn'),'active',boostSelected);hudSet($('brakePad'),'disabled',active);hudSet($('boostBtn'),'disabled',active||(shipBoost?.cooldown||0)>0);setText($('flightSpeedMin'),active&&surface.phase!=='parked'&&surface.phase!=='countdown'?'5 m/s':'0');const remaining=shipBoost?.remaining??20,cooldown=shipBoost?.cooldown||0;hudSet($('boostTimerTrack').dataset,'state',cooldown>0?'cooldown':shipBoost?.active?'active':boostSelected?'armed':'ready');hudSet($('boostTimerFill').style,'width',(cooldown>0?cooldown/3:remaining/20)*100+'%');writeUI($('boostTimerText'),active?'Boost unavailable inside bodies':cooldown>0?'Boost cooldown · '+cooldown.toFixed(1)+'s':shipBoost?.active?'Boost · '+remaining.toFixed(1)+' / 20s':boostSelected?'Boost armed · hold Thrust':'Boost ready · 20s');let shade=$('boostCooldownOverlay');if(!shade){shade=document.createElement('span');shade.id='boostCooldownOverlay';shade.setAttribute('aria-hidden','true');$('boostBtn').append(shade)}const shadeRatio=cooldown>0?cooldown/3:shipBoost?.active?remaining/20:0;hudSet(shade,'hidden',shadeRatio<=0);hudSet(shade.style,'height',Math.max(0,Math.min(1,shadeRatio))*100+'%');hudSet($('boostBtn'),'title',active?'Boost unavailable inside bodies':cooldown>0?'Boost cooling down':boostSelected?'Boost armed · hold Thrust':'Select boost');
}
