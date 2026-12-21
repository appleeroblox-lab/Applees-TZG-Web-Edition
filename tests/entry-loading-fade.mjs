import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {accountGate} from '../public/account-gate.js';
import {installEntryPresentation} from '../public/entry-presentation.js';
const {document,window}=parseHTML('<html><body><div id="boot" class="hidden"><h1 class="bootTitle"></h1><div class="bootProgressRow"></div><p id="bootStatus"></p><p id="sourceDetail"></p><div id="sourceProgress"></div><b id="sourcePercent"></b><button id="launchBtn"></button></div></body></html>');
const root=accountGate(document),boot=document.getElementById('boot');root.hidden=false;root.dataset.entry='form';
window.matchMedia=()=>({matches:false});const events=[];
window.Element.prototype.animate=function(frames,options){events.push(this.id);assert.notEqual(this.id,'entryLoadingFade');return {finished:Promise.resolve()}};
const presentation=installEntryPresentation(root);await presentation.load(async update=>{assert(root.hidden);assert(!boot.classList.contains('hidden'));assert(!document.getElementById('entryLoadingFade'));update(75)});
assert(boot.classList.contains('hidden'));assert(!root.hidden);
// The loading artwork stays visible during slow title animation, without black cover.
let releaseTitle;const originalAnimate=window.Element.prototype.animate;
window.Element.prototype.animate=function(frames,options){if(this.classList.contains('bootTitle'))return {finished:new Promise(resolve=>releaseTitle=resolve)};return originalAnimate.call(this,frames,options)};
root.dataset.preload='true';const slow=presentation.startLoading();await new Promise(resolve=>setImmediate(resolve));assert(root.hidden);assert(document.body.classList.contains('authenticatedBoot'));assert(!boot.classList.contains('hidden'));assert(!document.getElementById('entryLoadingFade'));releaseTitle();await slow;window.Element.prototype.animate=originalAnimate;root.hidden=false;boot.classList.add('hidden');
await assert.rejects(presentation.load(async()=>{throw Error('Offline')}),/Offline/);assert(!root.hidden);assert(boot.classList.contains('hidden'));assert(!document.getElementById('entryLoadingFade'));
console.log('PASS direct loading artwork handoff, slow title timing and offline cleanup without a black overlay.');

// Guest hydration must not reinitialize the bootstrap-owned progress bar or hide it.
window.__loadingSources=true;document.body.classList.add('authenticatedBoot');boot.classList.remove('hidden');document.getElementById('sourceProgress').style.width='92%';root.hidden=false;
await presentation.load(async update=>{assert(root.hidden);assert(!boot.classList.contains('hidden'));update(10);assert.equal(document.getElementById('sourceProgress').style.width,'92%')},{guest:true});
assert(!boot.classList.contains('hidden'));assert.equal(document.getElementById('sourceProgress').style.width,'92%');window.__loadingSources=false;
console.log('PASS guest bootstrap retains ownership and monotonic progress while account setup runs.');
