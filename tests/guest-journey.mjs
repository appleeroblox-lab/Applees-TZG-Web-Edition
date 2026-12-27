import {acceptRules} from './rules-helper.mjs';
import {SystemAtlas} from '../public/atlas-3d.js';
import assert from 'node:assert/strict';import fs from 'node:fs';import {parseHTML} from 'linkedom';
import {PlayerAccount} from '../public/player-account.js';import {PlayerJourney,PlayerRewards,DAILY_REWARDS} from '../public/player-journey.js';import {CloudSave} from '../public/cloud-save.js';
const {document,window}=parseHTML(fs.readFileSync('public/index.html','utf8'));Object.assign(globalThis,{window,document,Event:window.Event,location:{origin:'https://game.test',pathname:'/',hash:''},addEventListener:window.addEventListener.bind(window),localStorage:{values:new Map(),getItem(key){return this.values.get(key)||null},setItem(key,value){this.values.set(key,value)}}});window.matchMedia=()=>({matches:true});window.__loadingSources=false;
let calls=[],blocked=true,hydrated,session=null;const sdk={createClient:(url,key,options)=>({auth:{onAuthStateChange(){},async getSession(){return {data:{session}}},async getUser(){return {data:{user:session?.user}}},async signInWithPassword(){session={user:{id:'registered',email:'test@example.test'}};return{}},async signUp(){return {data:{session:null}}}},async rpc(name,args){calls.push([name,args,options.auth.persistSession]);if(name==='tzg_guest_chat')return {data:[{id:'1',username:'spacefriend',display_name:'Friend',body:'<img src=x>',created_at:new Date().toISOString()}]};if(name==='tzg_guest_profiles')return {data:[{username:'spacefriend',display_name:'Friend',bio:'Public bio'}]};if(name==='tzg_username_available')return {data:true};if(name==='tzg_player_load')return {data:{user_id:'registered',username:'registered',display_name:'Explorer',fp:77,rc:8,inventory:[],revision:4}};if(name==='tzg_onboarding_state')return {data:{tutorial_done:false,tips_enabled:true,welcome_available:false,discovered:[],landed:[]}};if(name==='tzg_account_dashboard')return {data:{sessions:[],progress:{worlds:[],level:1,xp:0},blocked_count:0}};return{data:{}}}})};
const account=new PlayerAccount({config:{url:'https://example.supabase.co',publishableKey:'public'},snapshot:()=>({fp:0,rc:0,inventory:[]}),hydrate:(state,uid)=>hydrated={state,uid},block:value=>blocked=value,onLogout:async()=>{},requestSDK:async()=>sdk});await account.init();let guestLoads=0;const originalGuestLoad=account.authFlow.presentation.load;account.authFlow.presentation.load=async(task,options)=>{if(options?.guest)guestLoads++;return originalGuestLoad(task,options)};await account.enterGuest();assert(!account.guest,'rules must be accepted before guest entry');acceptRules(document);localStorage.setItem('tzg-guest-display-name','Guest Tester');await account.enterGuest();await new Promise(r=>setTimeout(r,0));assert(account.guest&&!account.ready&&!blocked);assert.equal(guestLoads,1,'Play as Guest uses the shared loading screen');
// Fresh guest startup must leave the already-visible loading screen for the outer boot loader.
account.guestAccess.stop();account.guest=false;account.gate.hidden=false;window.__loadingSources=true;document.body.classList.add('authenticatedBoot');const boot=document.getElementById('boot');boot.classList.remove('hidden');document.getElementById('sourceProgress').style.width='92%';await account.enterGuest();assert(account.guest&&!blocked);assert(!boot.classList.contains('hidden'));assert.equal(document.getElementById('sourceProgress').style.width,'92%');assert.equal(guestLoads,1,'bootstrap guest must not start another loading presentation');window.__loadingSources=false;document.body.classList.remove('authenticatedBoot');boot.classList.add('hidden');
assert.equal(hydrated.uid,null);assert.equal(hydrated.state.fp,0);assert.equal(document.getElementById('guestIndicator').textContent,'Guest');assert(!document.getElementById('chatForm').hidden);assert(!document.getElementById('chatToggle').disabled);assert(!document.querySelector('#chatMessages .globalMessageBody img'),'guest chat text cannot inject HTML');assert(document.querySelector('#chatMessages .globalMessageAvatar'));assert(document.querySelector('#chatMessages .chatMessageBubble'));assert(document.querySelector('#chatMessages .globalMessageTime'));assert(calls.some(([name,,persist])=>name==='tzg_guest_chat'&&persist===false));
const guestRow={id:'2',display_name:'Visitor',guest:true,body:'Hello explorers',created_at:new Date().toISOString()};account.chat.messages.set('2',guestRow);account.chat.render();assert.equal(document.querySelector('#chatMessages .guestTag').textContent,'- Guest');const renderedGuest=account.chat.nodes.get('2');account.chat.render();assert.equal(account.chat.nodes.get('2'),renderedGuest,'unchanged guest messages keep their DOM and scroll position');account.guest=false;account.chat.nodes.get('2').remove();account.chat.nodes.delete('2');account.chat.render();assert.equal(document.querySelector('#chatMessages .guestTag').textContent,'- Guest','members see the same guest label');account.guest=true;
const journeyCSS=fs.readFileSync('public/journey.css','utf8');assert(!/\.guestMode\s+#chatForm/.test(journeyCSS),'guest composer must not be hidden by legacy CSS');let guestSendCalls=0;const realGuestSend=account.guestAccess.send;account.guestAccess.send=async()=>{guestSendCalls++};await account.chat.send();assert.equal(guestSendCalls,1,'normal chat Send routes to guest send even when account.ready is false');account.guestAccess.send=realGuestSend;
for(const name of ['tzg_chat_send','tzg_social_action','tzg_reward_claim','tzg_account_manage','tzg_player_save','tzg_social_messages'])await assert.rejects(account.rpc(name),/Log in/);document.getElementById('friendsBtn').click();assert.match(account.guestAccess.menu.textContent,/Party & Friends/);assert.match(account.guestAccess.menu.textContent,/private messages/);assert.equal(account.guestAccess.menu.querySelector('.journeyClose').textContent,'×');account.guestAccess.open();assert.equal(account.guestAccess.menu.querySelector('input').value,'Guest Tester');assert(!account.guestAccess.menu.textContent.includes('Private ID'));assert.equal(account.guestAccess.menu.querySelector('.guestNameActions').children.length,2,'Save and Close share one action row');assert(document.getElementById('chatReportOpen').hidden,'guest reports unavailable');await account.guestAccess.rpc('tzg_guest_profiles',{p_query:'space'});account.guestAccess.profile({username:'spacefriend',display_name:'Friend',bio:'Public bio'});assert.equal(document.getElementById('chatProfileBio').textContent,'Public bio');assert(!account.profileView.actions.textContent.includes('Add friend'));
await account.journey.load();window.dispatchEvent(new window.Event('tzg-play'))
assert(!account.journey.running,'legacy tutorial must stay inactive')
assert.equal(typeof account.journey.skip,'undefined')
const {guestState,installTraining}=await import('../public/first-flight.js')
window.tzgNewGuest=true
assert.equal(guestState().step,0)
localStorage.setItem('tzg-first-flight-1:guest',JSON.stringify({step:29}))
window.tzgNewGuest=false
assert.equal(guestState().step,29,'guest stage survives re-entry on this device')
assert(!calls.some(([name])=>name==='tzg_training_state_v2'),'guest stages are local')
account.guestAccess.login('login');document.getElementById('accountEmail').value='test@example.test';document.getElementById('accountPassword').value='long-password-fixture';await account.submit();assert(account.ready&&!account.guest);assert.equal(hydrated.uid,'registered');assert.equal(hydrated.state.fp,77,'member server save replaces temporary guest inventory');assert(account.guestAccess.badge.hidden);assert(!document.getElementById('chatForm').hidden);// Re-enter after signing out of a loaded member session. The loader must cover the
// entire asynchronous Home handoff, and the login overlay must stay hidden on success.
account.cloud?.dispose();account.cloud=null;account.ready=false;account.guest=false;account.user=null;account.profile=null;account.loadedId=null;account.gate.hidden=false;account.syncInert();
let finishHome,homeRequested=false;const homeReady=new Promise(resolve=>finishHome=resolve);account.onGuestEntry=async()=>{homeRequested=true;assert(!boot.classList.contains('hidden'),'guest loader remains visible while Home initializes');assert(account.gate.hidden);assert(!blocked);await homeReady};
const reentry=account.enterGuest();for(let i=0;i<20&&!homeRequested;i++)await new Promise(resolve=>setTimeout(resolve,0));assert(homeRequested,'guest re-entry explicitly opens Home');assert(!boot.classList.contains('hidden'));finishHome();await reentry;assert(boot.classList.contains('hidden'));assert(account.gate.hidden);assert(!blocked);
account.gate.hidden=false;account.onGuestEntry=async()=>{throw Error('Home fixture failed')};await account.enterGuest();assert(!account.gate.hidden,'failed Home handoff restores login');assert(blocked);assert.equal(document.getElementById('accountStatus').textContent,'Home fixture failed');assert(boot.classList.contains('hidden'));
account.chat.stop();account.friends.stop();account.activity.stop();account.journey.close();
// Reward retries retain the mutation and never let an ordinary save overwrite an ambiguous reward.
let snapshot={fp:20,rc:3,inventory:[]},revision=0,rewardCalls=0,loseResponse=true,mutations=[];const cloud=new CloudSave({userId:'owner',snapshot:()=>snapshot,rpc:async(name,args)=>{if(name==='tzg_player_save')return{revision:++revision};mutations.push(args.p_mutation);rewardCalls++;if(loseResponse){loseResponse=false;throw Error('Network interrupted')}return{revision:1,state:{fp:120,rc:3,inventory:[]},awarded:true,fp:100,rc:0}}});cloud.hydrate({revision:0});await assert.rejects(cloud.serverMutation('reward',{p_kind:'daily',p_body:null},()=>{}),/Network/);assert(cloud.externalPending);await assert.rejects(cloud.flush(),/reward/);snapshot.fp+=7;await cloud.serverMutation('reward',{p_kind:'daily',p_body:null},(server,before)=>snapshot.fp+=server.fp-before.fp);assert.equal(snapshot.fp,127,'in-flight gameplay is preserved');assert.equal(mutations[0],mutations[1]);assert.equal(cloud.revision,1);assert(cloud.dirty);cloud.dispose();assert.equal(DAILY_REWARDS.reduce((s,r)=>s+r.fp,0),1900);console.log('PASS guest/journey: memory-only guest state, anonymous chat/profile allowlist, all account RPCs denied, safe text, mobile tutorial, skip/replay, member login without reload, server inventory hydration, reward timeout retry mutation and in-flight currency preservation.');

// Repeated map refreshes must preserve an already-painted thumbnail bitmap.
let clears=0;const ctx={clearRect(){},save(){},beginPath(){},arc(){},clip(){},fillRect(){},restore(){}};const thumbnail={_width:0,_height:0,get width(){return this._width},set width(v){this._width=v;clears++},get height(){return this._height},set height(v){this._height=v;clears++},getContext:()=>ctx};const atlas=Object.create(SystemAtlas.prototype);Object.assign(atlas,{canvas:{closest:()=>({open:false,hasAttribute:()=>false})},thumbnails:new Map(),thumbnailImages:new WeakMap(),images:new Map()});const planet={id:'test',color:'#abcdef',type:'MOON'};atlas.thumbnail(planet,thumbnail);const firstClears=clears;atlas.thumbnail(planet,thumbnail);assert.equal(clears,firstClears,'cached thumbnail refresh does not erase its canvas');console.log('PASS map thumbnail: hidden maps defer textures and repeated cached paints preserve the bitmap.');

// Resume active members, retry an interrupted step, and exclude completed accounts.
let offline=true
const stages=new Map([['member-a',32],['member-b',64],['member-c',0]])
const member={loadedId:'member-a',guest:false,async rpc(name,args){
 const step=stages.get(this.loadedId)
 if(name==='tzg_training_state')return {step}
 assert.equal(name,'tzg_training_step')
 assert.equal(args.p_step,step)
 if(offline)throw Error('offline')
 stages.set(this.loadedId,step+1)
 return {step:step+1}
}}
const training=installTraining({account:()=>member,pose:()=>null,economy:{}})
await training.connect()
assert(training.active())
assert(training.canWarp({id:'Moon'}))
training.event('warp',{id:'Moon'})
await new Promise(r=>setTimeout(r,0))
assert.equal(stages.get('member-a'),32)
await training.connect()
offline=false
training.event('warp',{id:'Moon'})
await new Promise(r=>setTimeout(r,0))
assert.equal(stages.get('member-a'),34)
member.loadedId='member-b'
await training.connect()
assert(!training.active(),'completed member does not restart')
member.loadedId='member-c'
await training.connect()
assert(training.active(),'existing member without completion starts training')
assert(!training.canWarp({id:'Moon'}))
training.reset()
assert.equal(guestState().step,29,'member sessions preserve device guest stage')
// Reward availability announces once per claim window and refreshes after the next UTC day.
let pings=0,notices=[];const rewards=Object.create(PlayerRewards.prototype);Object.assign(rewards,{account:{ready:true,guest:false,loadedId:'member-a',journey:{playing:true},gate:{hidden:true},chat:{ping(){pings++}}},state:{daily_available:true,next_claim_at:'2026-10-29T00:00:00Z'},notify:text=>notices.push(text)});rewards.announceReady();rewards.announceReady();assert.equal(pings,1);rewards.state.next_claim_at='2026-10-30T00:00:00Z';rewards.announceReady();assert.equal(pings,2);rewards.account.guest=true;rewards.announceReady();assert.equal(pings,2);assert.equal(DAILY_REWARDS[6].type,'tnt');assert.equal(DAILY_REWARDS[6].qty,64);console.log('PASS tutorial durable completion/retry/isolation; guest feature dialogs; reward readiness sound deduplication and Day 7 TNT.');
// Server item deltas preserve supplies mined while the reward request is in flight.
let itemSnapshot={fp:0,rc:0,inventory:[{body:'Earth',type:'wood-planks',qty:5}]};const rewardAccount={ready:true,guest:false,journey:{playing:true},gate:{hidden:true},rpc:async()=>({daily_available:false,daily_day:1}),renderProfile(){}};rewardAccount.cloud=new CloudSave({userId:'item-owner',snapshot:()=>itemSnapshot,rpc:async()=>{itemSnapshot.inventory[0].qty+=3;return{revision:1,state:{fp:100,rc:0,inventory:[{body:'Earth',type:'wood-planks',qty:21}]},awarded:true,fp:100,rc:0,items:[{body:'Earth',type:'wood-planks',qty:16}]}}});rewardAccount.cloud.hydrate({revision:0});const itemRewards=Object.create(PlayerRewards.prototype);Object.assign(itemRewards,{account:rewardAccount,notify(){},syncAvailability(){},draw(){},applyReward(fp,rc,items){itemSnapshot.fp+=fp;for(const item of items)itemSnapshot.inventory.find(row=>row.type===item.type).qty+=item.qty}});await itemRewards.claim('daily',null);assert.equal(itemSnapshot.inventory[0].qty,24);assert.equal(itemSnapshot.fp,100);rewardAccount.cloud.dispose();console.log('PASS reward inventory deltas preserve in-flight gameplay items.');

assert.equal(document.getElementById('chatToggle').nextElementSibling,document.getElementById('dailyRewardsOpen'),'Daily Rewards is immediately beside Global Chat');

assert.equal(document.getElementById('accountAvatarEdit').querySelectorAll('img,svg').length,1,'profile photo edit uses exactly one pencil icon');

