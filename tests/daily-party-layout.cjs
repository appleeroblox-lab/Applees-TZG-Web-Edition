const fs=require('fs'),pw=require('playwright');
(async()=>{
const browser=await pw.chromium.launch({headless:true});
try{
const p=await browser.newPage({deviceScaleFactor:2});p.on('pageerror',e=>console.log(e.message));
let html=fs.readFileSync('public/index.html','utf8').match(/<link [^>]*href="[^"]*\.css[^"]*"[^>]*>/g).join('')+'<link rel="stylesheet" href="home-experiment.css"><body class="referenceHUD" style="background:linear-gradient(155deg,#173353,#061224 70%,#234169)"><div hidden><button id="friendsBtn"></button><button id="chatToggle"></button></div>';
await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<!doctype html>'+html}):fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await p.goto('http://localhost/');
await p.evaluate(async()=>{
const {PlayerRewards}=await import('./player-journey.js'),{FriendsUI}=await import('./friends-ui.js');
let people=['Nova','Orion','Sky','Atlas'].map((name,i)=>({username:name,display_name:name,verified:i===0,online:i!==2,avatar:null}));
let rooms=['Orbit Crew','Nova','Orion','Sky','Atlas'].map((name,i)=>({id:String(i+1),name,kind:i?'dm':'group',peer:people[i-1],members:i?[people[i-1]]:people}));
const messages=['Ready for launch?','On my way!','Meet at the landing pad.'].map((body,i)=>({id:i+1,profile:people[i],own:i===1,body,created_at:new Date(Date.now()-(3-i)*60000).toISOString()}));
let account={ready:true,loadedId:'a',profile:people[1],chat:{},rpc:async(n,a)=>({tzg_onboarding_state:{daily_day:5,daily_available:true},tzg_social_search:[people[0]],tzg_social_state:{rooms,friends:people,blocked:[],incoming:[],outgoing:[]},tzg_social_notifications:{rooms:[]},tzg_social_room:rooms.find(r=>r.id===a?.p_room),tzg_social_messages:a?.p_room==='1'?messages:[messages[(+a?.p_room||0)%3]]})[n]};
window.d=new PlayerRewards({account});window.f=new FriendsUI(account);f.unreadRooms={'2':2};await d.open();f.root.hidden=false;await f.refresh();await f.openRoom('1');});
await p.waitForTimeout(600);
for(let home of [false,true])for(let [width,height]of [[568,320],[844,390],[1024,768],[1440,900]]){
await p.setViewportSize({width,height});await p.evaluate(h=>document.body.classList.toggle('homeExperimentOpen',h),home);
for(let id of ['dailyRewards','friendsPanel']){
await p.evaluate(id=>{for(let n of [d.root,f.root])n.style.opacity=n.id===id?'1':'0'},id);
let r=await p.locator('#'+id).boundingBox();
const expected=id==='friendsPanel'?[425,Math.min(348.5,height-70)]:home?[360,Math.min(454,height*.72)]:height<=500?[527,height-24]:[425,465];
if(Math.abs(r.width-expected[0])>.1||Math.abs(r.height-expected[1])>.1||Math.abs(r.x+r.width/2-width/2)>.1||Math.abs(r.y+r.height/2-height/2)>.1)throw Error(id+' size/centering at '+width);

if(process.env.SCREENSHOTS&&((home&&width===844)||(!home&&[844,1440].includes(width))||(home&&width===568)))await p.screenshot({path:id+(home?'Home':'')+width+'.png',clip:{x:r.x-10,y:r.y-10,width:r.width+20,height:r.height+20}});
}}
await p.evaluate(async()=>{
 const ok=(cond,msg)=>{if(!cond)throw Error(msg)};
 const $=s=>document.querySelector(s);
 ok(document.querySelectorAll('.dailyRewardCard').length===7,'cycle');
 ok(document.querySelectorAll('.claimedReward').length===4,'collected');
 ok(!$('.rewardFooter button').disabled,'ready');
 d.state.daily_available=false;d.state.next_claim_at=Date.now()+60000;d.draw();
 ok($('.rewardFooter button').disabled&&!$('.currentReward'),'not ready');
 d.state.daily_available=true;d.draw();let calls=0;
 d.account.cloud={serverMutation:async(name,args)=>{ok(name==='tzg_reward_claim'&&args.p_kind==='daily','claim');calls++;return {awarded:false}}};
 $('.rewardFooter button').click();await new Promise(r=>setTimeout(r,30));ok(calls===1,'claim call');
 d.root.close();document.body.classList.remove('homeExperimentOpen');
 const wait=async()=>{for(let i=0;i<50&&(f.busy||f.loading);i++)await new Promise(r=>setTimeout(r,10))};
 ok($('.roomRail .verifiedBadge')&&$('.roomRail .conversationUnread:not([hidden])'),'badges');
 $('.friendCompose textarea').value='draft';
 $('.roomRail button[aria-pressed=false]').click();await wait();
 ok(f.room.id!=='1'&&!$('.friendCompose textarea').value,'switch');
 let sent;const rpc=f.account.rpc;f.account.rpc=async(n,a)=>{if(n==='tzg_social_send')sent=a;return rpc(n,a)};
 $('.friendCompose textarea').value='test';$('.friendCompose button[type=submit]').click();await wait();ok(sent.p_body==='test'&&sent.p_room===f.room.id,'send');
 for(const key of ['friends','requests','blocked','chats']){
  $('#friendsTabs [data-tab='+key+']').click();await wait();ok(f.page===key&&!f.room,'tab '+key)
 }
 ok($('.chatChooser')&&$('#friendSearchName').offsetWidth>0,'picker');
 await f.search('Nova','players');ok(f.body.textContent.includes('Nova'),'player search');$('#friendNewGroup').click();await wait();ok($('.newGroupForm'),'new group');
 return true;
});
console.log('PASS');}finally{await browser.close()}
})()
