const fs=require('fs'),pw=require('playwright');
(async()=>{
const browser=await pw.chromium.launch({headless:true});
try{
const page=await browser.newPage({deviceScaleFactor:2});page.on('pageerror',e=>console.log(e.message));
let html=fs.readFileSync('public/index.html','utf8').match(/<link [^>]*href="[^"]*\.css[^"]*"[^>]*>/g).join('')+'<link rel="stylesheet" href="home-experiment.css"><body class="referenceHUD homeExperimentOpen" style="background:linear-gradient(160deg,#74bdec,#e6f7ff 60%,#6395ae)"><button id="accountBtn" style="visibility:hidden"></button><section id="friendsPanel" style="visibility:hidden"></section>';
await page.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<!doctype html>'+html}):fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await page.goto('http://localhost/');
await page.evaluate(async()=>{
const {Achievements}=await import('./achievements.js'),{ACHIEVEMENTS}=await import('./achievement-catalog.js?v=174');window.catalog=ACHIEVEMENTS;
const state=catalog.map((a,i)=>({...a,available:true,progress:i===0?a.target:Math.floor(a.target*.35),claimed_at:i===0||i>64,completed_at:i===0||i>64}));
window.ui=new Achievements({account:{ready:true,loadedId:'test',rpc:async()=>state}});ui.open();await ui.refresh();});
await page.waitForTimeout(500);
for(const [width,height]of [[568,320],[640,360],[844,390],[1024,768],[1280,720],[1440,900]]){
await page.setViewportSize({width,height});await page.waitForTimeout(120);
const data=await page.evaluate(()=>{const a=ui.root.getBoundingClientRect(),b=friendsPanel.getBoundingClientRect();return [a.width,a.height,b.width,b.height,a.x+a.width/2-innerWidth/2,a.y+a.height/2-innerHeight/2,ui.list.clientHeight,[...ui.root.querySelectorAll('*')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.className).slice(0,5)]});if(data[0]!==data[2]||data[1]!==data[3]||data[4]||data[5]||data[7].length)throw Error(JSON.stringify(data));
}
await page.evaluate(()=>{
const ok=(v,m)=>{if(!v)throw Error(m)};
ok(ui.list.children.length===80,'count');let total=0;
for(const b of ui.side.children){b.click();ok(+b.lastChild.textContent===ui.list.children.length,'counts');total+=ui.list.children.length;
for(const opt of ui.filter.options){ui.filter.value=opt.value;ui.filter.onchange();for(const card of ui.list.querySelectorAll('article'))ok(opt.value==='All'||card.querySelector('.achievementRarity').textContent===opt.value,'rarity')}
ui.filter.value='All'}
ok(total===160,'categories');ui.side.firstChild.click();ui.search.value='launch a spaceship';ui.search.oninput();ok(ui.list.children.length===1,'search');ui.filter.value='Rare';ui.filter.onchange();ok(ui.list.textContent.includes('No matching'),'empty');ui.filter.value='All';ui.search.value='';ui.draw();ui.playing=true;
const a=ui.cards.get('002').action;ok(ui.cards.get('001').action.textContent==='Claimed','claim');a.click();ok(!ui.hud.hidden,'hud');ui.owner=null;ui.draw();ok(a.textContent==='Untrack','restore');a.click();ok(ui.hud.hidden,'untrack');a.click();ui.rows.get('002').completed_at=true;ui.draw();ok(ui.hud.hidden,'completion');ui.account.guest=true;ui.draw();ok(a.disabled,'guest')});console.log('PASS')
}finally{await browser.close()}
})()
