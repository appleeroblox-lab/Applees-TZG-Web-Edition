import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseHTML} from 'linkedom';
import * as T from '../public/vendor/three.module.js';
import {entryLayout,dragAngle,entryCameraStep,ENTRY_MAX_ANGLE,ENTRY_EARTH_GAP,ENTRY_DEPTHS,ENTRY_ATMOSPHERE_RADIUS} from '../public/entry-backdrop.js';
import {DeviceGyro,installGyroControls} from '../public/device-gyro.js';
import {accountGate} from '../public/account-gate.js';
import {AccountAuthFlow} from '../public/account-auth-flow.js';
import {acceptRules} from './rules-helper.mjs';
// Screen-height proportions remain stable, with a safe portrait layout.
for(const aspect of [.35,.56,1,1.78,2.4,4,8]){
 const layout=entryLayout(aspect);
 assert(Math.abs(layout.earth.x-layout.earth.diameter/(2*aspect)-ENTRY_EARTH_GAP)<1e-8);
 assert(layout.earth.diameter<=.94);
 assert(layout.ship.width<=aspect*.45);
 assert(layout.moon.x>1);
}
assert.equal(entryLayout(16/9).earth.diameter,.94);
assert(ENTRY_ATMOSPHERE_RADIUS<=1.05 && ENTRY_ATMOSPHERE_RADIUS>1,"bright atmosphere remains a thin shell");
assert(ENTRY_DEPTHS.ship>20 && ENTRY_DEPTHS.ship<24,"ship and long exhaust are in the foreground while preserving angular size");
assert(ENTRY_DEPTHS.sun<-1000 && ENTRY_DEPTHS.sun<ENTRY_DEPTHS.moon*50, "Sun remains at a genuinely distant world-space position");
assert.deepEqual(dragAngle({x:0,y:0},10000,-10000),{x:ENTRY_MAX_ANGLE,y:-ENTRY_MAX_ANGLE});
const dragTarget=dragAngle({x:0,y:0},300,-200);
let cameraOffset=entryCameraStep({x:0,y:0},dragTarget,1/60,true);
assert(cameraOffset.x>0 && cameraOffset.x<dragTarget.x,'drag eases rather than snapping');
for(let i=0;i<60;i++)cameraOffset=entryCameraStep(cameraOffset,dragTarget,1/60,true);
let previous=Math.abs(cameraOffset.x);
for(let i=0;i<120;i++){cameraOffset=entryCameraStep(cameraOffset,{x:0,y:0},1/60,false);assert(Math.abs(cameraOffset.x)<previous);previous=Math.abs(cameraOffset.x)}
assert(Math.abs(cameraOffset.x)<.0001 && Math.abs(cameraOffset.y)<.0001,'release restores the original camera');

const {document,window}=parseHTML('<html><body><div id="boot" class="hidden"><h1 class="bootTitle">Loading</h1><div class="bootProgressRow"><div id="sourceProgress"></div><b id="sourcePercent"></b></div><p id="bootStatus"></p><p id="sourceDetail"></p><button id="launchBtn"></button></div><button id="tiltEnable"></button><button id="tiltCalibrate"></button></body></html>');
Object.assign(globalThis,{window,document,location:{origin:'https://game.test',pathname:'/'}});
const storage=new Map([['tzg-rules-accepted','2026-11-13']]);window.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const root=accountGate(document),create=()=>new AccountAuthFlow({root,client:()=>({}),onSuccess(){}});let flow=create();
assert(!document.getElementById('accountRulesAccepted').checked,'old preaccepted consent is not reused');
document.getElementById('accountRulesAccepted').checked=true;document.getElementById('accountRulesAccepted').onchange();assert(!root.rulesAllowed(),'checkbox alone cannot bypass Scroll and Accept');
acceptRules(document);assert(root.rulesAllowed());
for(let i=0;i<3;i++){flow=create();assert.equal(root.querySelectorAll('.birthdaySelects button').length,3,'one Month, Day and Year after every remount');assert(root.rulesAllowed(),'verified consent survives reuse');}
root.hidden=false;root.dataset.entry='form';const presentation=flow.presentation;let loads=0;
for(let i=0;i<2;i++){await presentation.load(async update=>{loads++;assert(root.hidden);assert(!document.getElementById('boot').classList.contains('hidden'));assert.equal(document.getElementById('sourcePercent').textContent,'Preparing · 0%');update(65);assert.equal(document.getElementById('sourceProgress').style.width,'65%')});assert(!root.hidden);assert(document.getElementById('boot').classList.contains('hidden'));assert.equal(document.getElementById('sourcePercent').textContent,'Ready · 100%')}
assert.equal(loads,2);await assert.rejects(presentation.load(async()=>{throw Error('Connection failed')}));assert(!root.hidden);assert(document.getElementById('boot').classList.contains('hidden'),'failed login releases loading overlay');
// Sensor permission, finite samples, screen rotation and stale-data neutral input.
let handler,permission='denied';const fake={DeviceOrientationEvent:{requestPermission:async()=>permission},screen:{orientation:{angle:0}},addEventListener:(name,fn)=>handler=fn};const sensor=new DeviceGyro(fake);assert(!await sensor.request());permission='granted';assert(await sensor.request());handler({beta:null,gamma:null});assert.equal(sensor.sample,null);handler({beta:0,gamma:0});const origin=sensor.sample;handler({beta:25,gamma:0});assert(Math.abs(sensor.axes(origin).pitch-1)<1e-6);assert(Math.abs(sensor.axes(origin).roll)<1e-6);fake.screen.orientation.angle=90;const axes=sensor.axes(origin);assert(Math.abs(axes.pitch)<1e-6);assert(Math.abs(axes.roll+1)<1e-6);sensor.sample.time-=1000;assert.deepEqual(sensor.axes(origin),{pitch:0,roll:0});
const control=installGyroControls({doc:document,win:window,mobile:true});assert(document.getElementById('gyroControls').disabled);assert.match(document.getElementById('gyroStatus').textContent,/This device does not support Gyro Controls/);assert.deepEqual(control.axes(),{pitch:0,yaw:0});
const html=fs.readFileSync('public/index.html','utf8');const {document:entry}=parseHTML(html);assert(entry.getElementById('sourcePercent').closest('.bootProgressTrack'),'percentage is inside the progress track');
console.log('PASS login composition at 7 aspect ratios and bounded drag, consent scroll enforcement, repeated birthday remounts, every-login loading/recovery, orientation permissions/calibration/stale samples and unsupported-device feedback.');

