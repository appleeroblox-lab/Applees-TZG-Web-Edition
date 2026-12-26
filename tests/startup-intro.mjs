import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseHTML} from 'linkedom';
import {playStartupIntro} from '../public/startup-intro.js';

const html=fs.readFileSync('public/index.html','utf8');
const {document}=parseHTML(html);
const root=document.getElementById('startupIntro');
assert(!root.querySelector('video,button,progress'));
assert(!html.includes('studio-intro.mp4'));
assert(html.indexOf('id="startupIntro"')<html.indexOf('id="boot"'));
assert.deepEqual([...root.querySelectorAll('.introText')].map(n=>n.textContent),['Applee Studios','The Zero Gravity','Web Edition']);
const manifest=JSON.parse(fs.readFileSync('public/source-manifest.json','utf8'));
const imports=JSON.parse(document.getElementById('releaseModuleMap').textContent).imports;
assert.equal(imports['./startup-intro.js?v=153'],'./startup-intro.js?v='+manifest.fileVersions['startup-intro.js']);
assert(!manifest.files.includes('videos/studio-intro.mp4'));
assert(manifest.files.includes('images/applee-studios.webp'));
assert(fs.existsSync('public/images/applee-studios.webp'));

let finish,reveals=0,rotate;
const phases=[];
document.fonts={load:async font=>{assert(font.includes('Fredoka One'));return [{}]}};
root.querySelector('img').decode=async()=>{};
for(const group of root.children)group.getAnimations=()=>{
 assert(group.classList.contains('playing'));
 phases.push(group);
 return [{finished:new Promise(resolve=>finish=resolve)}];
};
const next=()=>new Promise(r=>setImmediate(r));
const options={doc:document,landscape:{isLandscape:()=>true,onChange(fn){rotate=fn;return ()=>rotate=null}},
 beforeReveal(){assert(!root.isConnected);reveals++}};
const done=playStartupIntro(options);
assert.equal(playStartupIntro(options),done);
await next();
assert.deepEqual(phases,[root.firstElementChild]);
finish();await next();
assert.deepEqual(phases,[...root.children]);
assert(!phases[0].classList.contains('playing'));
assert.equal(reveals,0);
finish();await done;
assert(!rotate);
await playStartupIntro(options);
assert.equal(reveals,1);
const missing=parseHTML('<html><body></body></html>').document;
await playStartupIntro({doc:missing,beforeReveal:()=>reveals++});
assert.equal(reveals,2);
console.log('PASS studio and title play once, in order, and release the existing loader');
