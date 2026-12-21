import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';import {installGameEntryFade,ENTRY_FADE_MS} from '../public/game-entry-fade.js';
const {document,window}=parseHTML('<html><body><div id="boot">Ready</div></body></html>'),frames=[],timers=new Map();let next=0;const fade=installGameEntryFade({doc:document,win:window,requestFrame:fn=>frames.push(fn),setTimer(fn,ms){assert([ENTRY_FADE_MS,ENTRY_FADE_MS+300].includes(ms));const id=++next;timers.set(id,fn);return id},clearTimer:id=>timers.delete(id)});
for(const event of ['tzg-ready','tzg-play']){window.dispatchEvent(new window.Event(event));const overlay=document.getElementById('gameEntryFade');assert(overlay);assert.equal(overlay.style.opacity,'1');frames.shift()();assert.equal(overlay.style.opacity,'1','black cover persists until the scene can render');frames.shift()();assert.equal(overlay.style.opacity,'0','black fades out after rendering');for(const [id,fn]of [...timers]){timers.delete(id);fn()}assert(!document.getElementById('gameEntryFade'),'fade releases all pointer input after completion')}
window.dispatchEvent(new window.Event('tzg-ready'));
window.dispatchEvent(new window.Event('tzg-home-loading'));
while(frames.length)frames.shift()();
assert.equal(document.getElementById('gameEntryFade').style.opacity,'1','Home assets keep the black cover in place');
assert.equal(timers.size,0);
window.dispatchEvent(new window.Event('tzg-home-ready'));
while(frames.length)frames.shift()();
assert.equal(document.getElementById('gameEntryFade').style.opacity,'0');
window.dispatchEvent(new window.Event('tzg-signed-out'));
assert(!document.getElementById('gameEntryFade'),'sign-out releases the entry cover');
document.body.classList.add('authenticatedBoot');
for(const event of ['tzg-ready','tzg-home-loading','tzg-home-ready']){window.dispatchEvent(new window.Event(event));assert(!document.getElementById('gameEntryFade'),'authenticated loading must not be covered by black');assert(!document.getElementById('boot').classList.contains('hidden'));}
document.getElementById('boot').classList.add('hidden');window.dispatchEvent(new window.Event('tzg-ready'));assert(!document.getElementById('gameEntryFade'),'guest boot must not create a black overlay if loading was accidentally hidden');document.body.classList.remove('authenticatedBoot');
const travel=document.createElement('div');travel.dataset.homeLoading='';document.body.append(travel);window.dispatchEvent(new window.Event('tzg-play'));assert(!document.getElementById('gameEntryFade'),'game loading artwork must not be covered by a black fade');travel.remove();
window.dispatchEvent(new window.Event('tzg-ready'));window.dispatchEvent(new window.Event('tzg-play'));assert.equal(document.querySelectorAll('#gameEntryFade').length,1);while(frames.length)frames.shift()();assert.equal(timers.size,1,'overlapping transitions do not accumulate timers or overlays');fade.dispose();assert.equal(timers.size,0);assert(!document.getElementById('gameEntryFade'));window.dispatchEvent(new window.Event('tzg-play'));assert(!document.getElementById('gameEntryFade'));console.log('PASS ready and Play black fades, render-before-reveal, repeated-trigger replacement, timer cleanup and disposal.');
