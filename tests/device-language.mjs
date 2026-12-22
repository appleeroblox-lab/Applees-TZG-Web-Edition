import assert from 'node:assert/strict';import fs from 'node:fs';import{parseHTML}from'linkedom';import{installDeviceSettings}from'../public/device-settings.js?v=100';import{installLocalization,installLoginLocalization,systemText}from'../public/localization.js';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const make=()=>parseHTML(html);const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};let {document,window}=make();Object.assign(globalThis,{document,window});const $=id=>document.getElementById(id);let applied=[];for(const id of ['assistCheck','adaptiveGraphics','audioCheck','labelsCheck'])$(id).onchange=e=>applied.push([id,e.target.checked]);
const first=installDeviceSettings(document,storage);$('assistCheck').checked=false;$('assistCheck').dispatchEvent(new window.Event('change',{bubbles:true}));$('adaptiveGraphics').checked=false;$('adaptiveGraphics').dispatchEvent(new window.Event('change',{bubbles:true}));$('sensitivity').value='5.7';$('sensitivity').dispatchEvent(new window.Event('input',{bubbles:true}));$('sfxVolume').value='0';$('sfxVolume').dispatchEvent(new window.Event('input',{bubbles:true}));first.dispose();({document,window}=make());Object.assign(globalThis,{document,window});document.getElementById('assistCheck').onchange=e=>applied.push(['assistRestored',e.target.checked]);installDeviceSettings(document,storage);assert.equal(document.getElementById('assistCheck').checked,false);assert.equal(document.getElementById('adaptiveGraphics').checked,false);assert.equal(document.getElementById('sensitivity').value,'5.7');assert.equal(document.getElementById('sfxVolume').value,'0');assert(applied.some(([key,value])=>key==='assistRestored'&&!value));assert(!values.has('cosmic-flight-v6'),'device settings do not depend on a flight/world snapshot');
// Restoring one setting can redraw other controls; each stored value must be reapplied.
{const test=make();const stored={getItem:k=>k==='tzg-device-settings-v1'?JSON.stringify({fovSlider:'75',exposureSlider:'1.7',labelsCheck:false}):null,setItem(){}};test.document.getElementById('fovSlider').oninput=()=>{test.document.getElementById('exposureSlider').value='1';test.document.getElementById('labelsCheck').checked=true};let exposure;test.document.getElementById('exposureSlider').oninput=e=>{exposure=e.target.value};installDeviceSettings(test.document,stored);assert.equal(exposure,'1.7');assert.equal(test.document.getElementById('labelsCheck').checked,false)}
// Only source-controlled UI text may be submitted to the translation API.
document.getElementById('settingsDialog').setAttribute('open','');const menu=document.createElement('div');menu.id='friendsPanel';menu.innerHTML='<button>Cancel</button><article class="friendMessage"><span class="messageBody">Cancel</span><button class="messageSender">Resume</button></article><article class="friendCard"><strong>Resume</strong><p>Cancel</p></article><input placeholder="Search usernames…" value="private@example.test">';document.body.append(menu);let requests=[];const localizer=installLocalization(document,{storage,observe:false,fetcher:async url=>{const query=new URL(url).searchParams;requests.push(query.get('q'));return{ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'translated '+query.get('q')}})}}});localizer.setLanguage('my');localizer.flush();assert.match(document.getElementById('settingsDialog').querySelector('.dialogHead h2').textContent,/ဆက်တင်/);assert.equal(menu.querySelector('.messageBody').textContent,'Cancel');assert.equal(menu.querySelector('.messageSender').textContent,'Resume');assert.equal(menu.querySelector('.friendCard strong').textContent,'Resume');assert.equal(menu.querySelector('input').getAttribute('placeholder'),'အသုံးပြုသူအမည် ရှာရန်…');assert.equal(menu.querySelector('input').value,'private@example.test');localizer.setLanguage('en');localizer.flush();assert.equal(document.getElementById('settingsDialog').querySelector('.dialogHead h2').textContent,'Settings');assert.equal(menu.querySelector('input').getAttribute('placeholder'),'Search usernames…');localizer.setLanguage('fr');localizer.flush();assert.equal(values.get('tzg-language-v1'),'fr');assert.equal(document.documentElement.lang,'fr');assert.equal(localizer.setLanguage('es'),false);assert.equal(requests.length,0);document.getElementById('systemLanguageOpen').onclick();assert.equal(document.querySelectorAll('.languageChoiceOptions button').length,5);document.querySelector('.languageChoiceOptions [data-language=en]').onclick();localizer.dispose();
for(const locale of ['my','fr','ja','th'])for(const label of ['SinglePlayer','Multiplayer','Announcement Inbox','Ready to Claim','Update Logs','Home Page music','Ultra Extreme+'])assert.notEqual(systemText(label,locale),label,locale+' missing '+label);
assert.match(systemText('Ready · Earth / Pad 01','my'),/အသင့်/);
// Pre-auth selector restores the same saved locale without initializing gameplay menus.
{const {document:pre,window:win}=make(),gate=pre.createElement('section');gate.id='accountGate';gate.innerHTML='<button id="guest">Play as Guest</button>';pre.body.append(gate);
 const store=new Map([['tzg-language-v1','my']]);Object.defineProperty(win,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});const login=installLoginLocalization(gate);
 assert.equal(pre.documentElement.lang,'my');assert.equal(gate.querySelector('#guest').textContent,systemText('Play as Guest','my'));assert.equal(pre.querySelector('.gameSelectTrigger'),null,'no hidden gameplay select controls before loading');
 const btn=gate.querySelector('#entryLanguageOpen');assert.equal(btn.textContent,'မြန်မာ');btn.onclick();assert.equal(pre.querySelectorAll('.loginLanguageChoice [data-language]').length,5);pre.querySelector('.loginLanguageChoice [data-language=en]').onclick();assert.equal(gate.querySelector('#guest').textContent,'Play as Guest');btn.onclick();pre.querySelector('.loginLanguageChoice [data-language=my]').onclick();assert.equal(store.get('tzg-language-v1'),'my');
 const game=installLocalization(pre);assert.equal(game,login,'game reuses the pre-auth language controller');assert.equal(game.language,'my');game.dispose();}
// Longer built-in descriptions are translated without touching player-generated text.
for(const language of ['my','fr','ja','th'])for(const message of ['Welcome and account thank-you messages stay forever. Other messages expire 7 days after claiming rewards or after reading if they have no rewards.','With this setting off, your account is deleted after 30 days of inactivity.','Could not load Home Page. Please try again.'])assert.notEqual(systemText(message,language),message);
const denied={getItem(){return null},setItem(){throw Error('blocked')}};installDeviceSettings(document,denied);assert(!document.getElementById('deviceSettingsStatus').hidden);console.log('PASS: immediate per-device persistence/reload independently of flight state, zero volume, restored handlers, Myanmar UI, English restoration, five offline language choices, private-text exclusion and storage-failure feedback.');
// Burmese grammar uses the destination/number before the action or unit.
assert.equal(systemText('Leaving Earth','my'),'Earth မှထွက်ခွာနေသည်');
assert.equal(systemText('Entering Mars...','my'),'Mars သို့ဝင်ရောက်နေသည်...');
assert.equal(systemText('Leaving Proto Earth…','my'),'Proto Earth မှထွက်ခွာနေသည်…');
assert.equal(systemText('Day 7','my'),'7 ရက်');
assert.equal(systemText('Day 12','my'),'12 ရက်');
assert.equal(systemText('Day 7 is ready now.','my'),'7 ရက်မြောက်ဆုကို ထုတ်ယူနိုင်ပါပြီ။');
assert.equal(systemText('7-Day Cycle','my'),'7 ရက် စက်ဝန်း');
assert.equal(systemText('1. Respect Other Players','my'),'1. အခြားကစားသူများကို လေးစားခြင်း');
assert.equal(systemText('Getting started 2 / 8','my'),'စတင်လေ့လာခြင်း 2 / 8');
assert.equal(systemText('Leaving Earth','fr'),'Départ d’Earth');
const {GAME_RULES}=await import('../public/entry-menu.js');
for(const locale of ['my','fr','ja','th'])for(const [title,lines] of GAME_RULES)for(const line of [title,...lines])assert.notEqual(systemText(line,locale),line);
const {ACHIEVEMENTS}=await import('../public/achievement-catalog.js');
for(const locale of ['my','fr','ja','th'])for(const a of ACHIEVEMENTS)for(const label of [a.name,a.requirement,a.category,a.rarity]){if(locale==='fr'&&label==='Rare')continue;assert.notEqual(systemText(label,locale),label,locale+': '+label)}
{
 const {document:doc}=make(),root=doc.createElement('section');root.id='beginnerTutorial';
 root.innerHTML='<p>Leaving Earth</p><p>Day 7</p><p>Getting started 2 / 8</p><p>Welcome, explorer</p><p>1. Respect Other Players</p><span translate="no">Day 7</span>';
 doc.body.append(root);const controller=installLocalization(doc,{storage,observe:false});controller.setLanguage('my');
 assert.deepEqual([...root.querySelectorAll('p')].map(x=>x.textContent),['Earth မှထွက်ခွာနေသည်','7 ရက်','စတင်လေ့လာခြင်း 2 / 8','စူးစမ်းလေ့လာသူ ကြိုဆိုပါတယ်','1. အခြားကစားသူများကို လေးစားခြင်း']);
 assert.equal(root.querySelector('span').textContent,'Day 7');
 controller.setLanguage('en');assert.deepEqual([...root.querySelectorAll('p')].map(x=>x.textContent),['Leaving Earth','Day 7','Getting started 2 / 8','Welcome, explorer','1. Respect Other Players']);controller.dispose();
}
console.log('PASS: natural Burmese travel/day order, all rules and 80 achievement translations, beginner tutorial, protected text and English fallback.');

const examples={
 fr:['Départ de Mars','Arrivée sur Earth…','Jour 12','Cycle de 12 jours','Premiers pas : 2 / 8'],
 ja:['Marsから離脱中','Earthに進入中…','12日目','12日間サイクル','はじめに 2 / 8'],
 th:['กำลังออกจากMars','กำลังเข้าสู่Earth…','วันที่ 12','รอบ 12 วัน','เริ่มต้นใช้งาน 2 / 8']
};
const english=['Leaving Mars','Entering Earth…','Day 12','12-Day Cycle','Getting started 2 / 8'];
for(const [locale,expected] of Object.entries(examples)){
 assert.deepEqual(english.map(x=>systemText(x,locale)),expected);
 const {document:doc}=make(),root=doc.createElement('section');root.id='beginnerTutorial';root.innerHTML=english.map(x=>'<p>'+x+'</p>').join('')+'<p>Welcome, explorer</p><p>1. Respect Other Players</p><span translate="no">Day 12</span>';
 doc.body.append(root);const controller=installLocalization(doc,{storage,observe:false});controller.setLanguage(locale);
 assert.deepEqual([...root.querySelectorAll('p')].slice(0,5).map(x=>x.textContent),expected);
 assert.notEqual(root.querySelectorAll('p')[5].textContent,'Welcome, explorer');
 assert.notEqual(root.querySelectorAll('p')[6].textContent,'1. Respect Other Players');
 assert.equal(root.querySelector('span').textContent,'Day 12');
 controller.setLanguage('en');assert.deepEqual([...root.querySelectorAll('p')].slice(0,5).map(x=>x.textContent),english);controller.dispose();
}
console.log('PASS: French, Japanese and Thai natural dynamic phrases, all rules and achievements, and reversible language switches.');
// Long login and chat sentences must localize, including text added after initial render.
const sentences=['You have reached the end of the rules.','Select a conversation','Select a conversation to start chatting','Choose a chat on the left or find a player to start a new one.','Penalties depend on the severity and frequency of violations. Serious violations may result in an immediate permanent ban.','Enter the six-digit code from your email.','Messages expire automatically. No edit or delete history is saved.'];
for(const locale of ['my','fr','ja','th'])for(const sentence of sentences)assert.notEqual(systemText(sentence,locale),sentence,locale+': '+sentence);
{
 const {document:doc}=make(),gate=doc.createElement('section');gate.id='accountGate';gate.innerHTML='<dialog id="gameRulesDialog"><p id="rulesScrollHint">Scroll to the end to accept the rules.</p></dialog>';doc.body.append(gate);
 const friends=doc.createElement('section');friends.id='friendsPanel';friends.innerHTML='<div class="chatPrompt"><strong>Select a conversation</strong><p>Choose a chat on the left or find a player to start a new one.</p></div><p class="friendMessage">You have reached the end of the rules.</p><article class="friendCard"><strong>Select a conversation</strong><p>Choose a chat on the left or find a player to start a new one.</p></article>';doc.body.append(friends);
 const controller=installLocalization(doc,{storage,observe:false});controller.setLanguage('my');
 gate.querySelector('#rulesScrollHint').textContent=sentences[0];controller.flush();
 assert.equal(gate.querySelector('#rulesScrollHint').textContent,'စည်းကမ်းများ၏ အဆုံးသို့ ရောက်ရှိပါပြီ။');
 for(const locale of ['fr','ja','th','en','my']){
  controller.setLanguage(locale);assert.equal(gate.querySelector('#rulesScrollHint').textContent,systemText(sentences[0],locale));
  assert.equal(friends.querySelector('.chatPrompt strong').textContent,systemText(sentences[1],locale));assert.equal(friends.querySelector('.chatPrompt p').textContent,systemText(sentences[3],locale));
  assert.equal(friends.querySelector('.friendMessage').textContent,sentences[0]);assert.equal(friends.querySelector('.friendCard strong').textContent,sentences[1]);assert.equal(friends.querySelector('.friendCard p').textContent,sentences[3]);
 }
 controller.dispose();
}
console.log('PASS: rules completion and conversation prompt localization in all five languages, dynamic text and player-written text protection.');
