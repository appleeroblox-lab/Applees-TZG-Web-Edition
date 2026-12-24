import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {checkedGameVersion} from '../public/singularity.js';
import {parseHTML} from 'linkedom';
const manifest=JSON.parse(fs.readFileSync(new URL('../public/source-manifest.json',import.meta.url),'utf8'));
const gameRevision=manifest.fileVersions?.['game.js']??manifest.version;
const {document,window}=parseHTML(fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8'));
let allow,download,launched=0,imported=0;const signedIn=new Promise(resolve=>allow=resolve),downloads=new Promise(resolve=>download=resolve),order=[];
const context=vm.createContext({document,window,console,Event:window.Event});
const auth=new vm.SyntheticModule(['authenticateFirst','installGameUI','playStartupIntro','installStartupLandscape','installGameEntryFade','preloadLoginResources'],function(){
 this.setExport('installGameUI',()=>{});this.setExport('installGameEntryFade',()=>({dispose(){}}));this.setExport('installStartupLandscape',()=>({ready:Promise.resolve()}));
 this.setExport('playStartupIntro',async({beforeReveal})=>beforeReveal());
 this.setExport('preloadLoginResources',()=>{order.push('download');return {ready:downloads,finish:()=>order.push('reveal login')}});
 this.setExport('authenticateFirst',async()=>{order.push('bind authentication');await signedIn;document.body.classList.add('authenticatedBoot')});
},{context});
const game=new vm.SyntheticModule([],()=>{document.getElementById('launchBtn').onclick=()=>launched++},{context});await game.link(()=>{});await game.evaluate();
const boot=new vm.SourceTextModule(fs.readFileSync(new URL('../public/boot-loader.js',import.meta.url),'utf8'),{context,importModuleDynamically:async specifier=>{imported++;assert.equal(specifier,'./game.js?v='+gameRevision);return game}});
const scanner=new vm.SyntheticModule(['installScanner','checkedGameVersion'],function(){
 this.setExport('installScanner',()=>{});
 this.setExport('checkedGameVersion',checkedGameVersion);
},{context});
await boot.link(specifier=>specifier==='./singularity.js'?scanner:auth);await boot.evaluate();const tick=()=>new Promise(r=>setTimeout(r,0));await tick();
assert.deepEqual(order,['download'],'download before exposing login');assert.equal(imported,0,'do not initialize gameplay during preload');
download({manifest,failed:0,total:20,downloaded:20});await tick();assert.deepEqual(order,['download','bind authentication','reveal login']);assert.equal(imported,0,'do not initialize gameplay before sign-in');
allow();for(let i=0;i<10;i++)await tick();assert.equal(imported,1);assert.equal(document.getElementById('launchBtn').textContent,'PLAY');assert.equal(document.getElementById('sourcePercent').textContent,'Preparing · 97%');assert.equal(launched,1,'ready game auto-enters without a Play button');
console.log('PASS: pre-login resources, bind auth before reveal, initialize game only after sign-in, and automatic home handoff.');
