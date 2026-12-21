import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../public/vendor/three.module.js';
import {maskForeground} from '../public/stellar-glare.js';
import {GameSound,ambienceFor,ambienceFile} from '../public/sound.js';
import {audioFixture,flushAudio} from './audio-fakes.mjs';
const camera=new T.PerspectiveCamera(60,1,.1,2000),star={pos:new T.Vector3(0,0,-1000),b:{}},mesh=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());mesh.position.set(10,0,-20);mesh.updateMatrixWorld(true);let polygons=0;const ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){polygons++},arc(){}};
const flight={system:'Sol',pos:new T.Vector3()},surface={active:false};maskForeground(ctx,camera,star,[],flight,surface,[],800,800,[mesh],12);assert.equal(polygons,0,'objects outside the glow do not rasterize triangles');mesh.position.x=0;mesh.updateMatrixWorld(true);maskForeground(ctx,camera,star,[],flight,surface,[],800,800,[mesh],12);assert(polygons>0,'foreground silhouettes still mask the star');
const fixture=audioFixture(),saved=new Map();globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};const streams=[];globalThis.Audio=class{constructor(src){this.src=src;this.volume=1;streams.push(this)}play(){return Promise.resolve()}pause(){this.paused=true}removeAttribute(){}load(){}};
const sound=new GameSound();sound.unlock();sound.mix.effects=.4;sound.levels.hit=.25;await sound.start('hit');let node=[...sound.nodes][0];assert(Math.abs(node.gain.gain.value-.035)<1e-6);sound.volume=.5;sound.refresh();assert.equal(node.gain.gain.value,.05);sound.save();const restored=new GameSound();assert.equal(restored.mix.effects,.4);assert.equal(restored.levels.hit,.25);
sound.ambience(true,'space');await flushAudio();sound.streamTime=performance.now()-100;sound.ambience(true,'space');assert.equal(streams.length,0,'background creates no HTML media/music player');const firstBackground=sound.streams.get('space');assert(firstBackground.volume>0);assert(fixture.sources.some(source=>source.loop&&source.started),'background loops through the game AudioContext');for(let i=0;i<30;i++){sound.streamTime=performance.now()-100;sound.ambience(true,'space')}assert(firstBackground.volume<=sound.volume*.2,'100% background is calibrated below effects volume');const startedCount=fixture.sources.length;sound.ambience(true,'space');await flushAudio();assert.equal(fixture.sources.length,startedCount,'opening menus does not recreate a playing environment loop');sound.ambience(true,'day');await flushAudio();for(let i=0;i<20;i++){sound.streamTime=performance.now()-100;sound.ambience(true,'day')}assert.equal(sound.streams.size,1);assert(fixture.sources.some(source=>source.loop&&source.stopped),'previous environment releases its buffer source');sound.setActive(false);assert.equal(sound.streams.size,0);assert(fixture.sources.filter(source=>source.loop).every(source=>source.stopped));
sound.setActive(true);
sound.ambience(true,'home');await flushAudio();
const homeLoop=fixture.sources.at(-1);
assert(homeLoop.loop&&homeLoop.started);
for(const track of ['home','login']){
 if(track==='login'){sound.stopAmbience('home');sound.ambience(true,track);await flushAudio()}
 const loop=fixture.sources.at(-1),stream=sound.streams.get(track),count=fixture.sources.length;
 sound.setActive(false);assert.equal(sound.context.state,'suspended');assert.equal(sound.streams.get(track),stream);assert(!loop.stopped,'focus loss preserves the music source');
 for(let i=0;i<20;i++)sound.ambience(false,track);
 assert.equal(sound.streams.get(track),stream,'inactive frames must not fade out the suspended track');
 sound.setActive(true);sound.ambience(true,track);await flushAudio();
 assert.equal(sound.context.state,'running');assert.equal(fixture.sources.length,count,'refocus must not restart the track');assert.equal(sound.streams.get(track),stream);
 sound.stopAmbience(track);assert(loop.stopped&&!sound.streams.has(track),'leaving the page still releases the track');
}
assert.equal(ambienceFile('home'),'./sounds/ambience-home.mp3');
assert.equal(ambienceFile('login'),'./sounds/ambience-login.mp3');
sound.stopAmbience('home');
assert(homeLoop.stopped&&!sound.streams.has('home'));
assert.equal(ambienceFor({active:true,body:{name:'Earth'},earthEnvironment:{hour:23}},flight),'night');assert.equal(ambienceFor({active:true,body:{name:'Earth'},earthEnvironment:{hour:10}},flight),'day');assert.equal(ambienceFor({active:true,body:{name:'Moon'}},flight),'spaceDeep');for(const name of ['space','spaceDeep','night','nightDeep','day','hazard'])assert.equal(fs.readFileSync(new URL('../public/sounds/ambience-'+name+'.ogg',import.meta.url)).toString('ascii',0,4),'OggS');await flushAudio();fixture.restore();delete globalThis.Audio;delete globalThis.localStorage;
console.log('PASS glow masking bounds, foreground silhouettes, audio mixing/persistence, streamed ambience transitions and background cleanup.');
