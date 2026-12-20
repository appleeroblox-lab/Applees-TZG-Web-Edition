import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({executablePath:process.env.TZG_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage();
 const html=fs.readFileSync('public/index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 await page.route('**/*',route=>{
  const file='public'+new URL(route.request().url()).pathname;
  return file==='public/'?route.fulfill({contentType:'text/html',body:html}):fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.fulfill({status:404});
 });
 await page.goto('http://localhost/');
 await page.evaluate(async()=>{
  const get=id=>document.getElementById(id);
  document.body.className='referenceHUD gameplayReady';get('boot').hidden=true;
  for(const [id,asset] of [['chatToggle','chat'],['friendsBtn','friends'],['accountBtn','account'],['mapBtn','globe'],['menuBtn','more']]){
   const b=get(id);b.querySelectorAll('svg,img').forEach(i=>i.remove());const img=new Image();img.src='icons/ui/'+asset+'.png';img.className='previewIcon';b.prepend(img);
  }
  for(const [id,after,asset] of [['dailyRewardsOpen','chatToggle','daily-rewards'],['achievementsBtn','accountBtn','achievement']]){
   const b=document.createElement('button'),img=new Image();b.id=id;img.src='icons/ui/update-'+asset+'.png';img.className='uiIcon';b.append(img);get(after).after(b);
  }
  const {installUITheme}=await import('./ui-theme.js');installUITheme();
  const {HomeExperiment}=await import('./home-experiment.js');
  window.home=new HomeExperiment({character:{body:{material:{color:{set(){}}}}},economy:{fp:125910,rc:43310},account:()=>({profile:{display_name:'Applee',public_id:7}})});
  home.transition=async f=>f();home.initScene=()=>{};home.frame=()=>{};
  const {installAnnouncementInbox}=await import('./announcement-inbox.js');
  installAnnouncementInbox({account:()=>({ready:true,guest:false,user:{id:'test'},rpc:async()=>[]}),open:()=>{},close:()=>{},visible:()=>false,home});
  get('chatToggle').disabled=false;get('friendsBtn').disabled=false;
  get('menuBtn').onclick=()=>home.toggleMore();
  window.geometry=nodes=>Array.from(nodes,n=>{const i=n.querySelector('img,svg'),b=n.getBoundingClientRect(),r=i.getBoundingClientRect();return {id:n.id||n.dataset.home,w:b.width,h:b.height,iw:r.width,ih:r.height,cx:r.x+r.width/2-b.x-b.width/2,cy:r.y+r.height/2-b.y-b.height/2}});
 });
 for(const [width,height] of [[1280,720],[844,390],[568,320]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(400);
  const result=await page.evaluate(async()=>{
   const delay=ms=>new Promise(r=>setTimeout(r,ms));
   const game=geometry(document.querySelectorAll('#gameTop .topLeftActions>button:not(#brand),#gameTop nav>button:not([hidden])'));
   const gameMenu=document.getElementById('utilityMenu'),homeMenu=home.moreMenu;
   home.toggleMore();const gameAnimating=gameMenu.getAnimations().length>0;await delay(280);
   const gameMenuCorrect=!gameMenu.hidden&&homeMenu.hidden&&!gameMenu.querySelector('[data-home="announcementInboxBtn"],#announcementInboxBtn,#homeMoreHelp');
   await home.open();await delay(430);
   const shortcuts=geometry([document.getElementById('chatToggle'),...home.root.querySelectorAll('.homeQuickIcon')]);
   const trigger=home.root.querySelector('[data-home="menuBtn"]');trigger.click();const homeAnimating=homeMenu.getAnimations().length>0;await delay(280);
   const m=homeMenu.getBoundingClientRect(),t=trigger.getBoundingClientRect();
   const homeMenuCorrect=!homeMenu.hidden&&gameMenu.hidden&&homeMenu.querySelectorAll('#homeMoreHelp').length===1&&homeMenu.querySelectorAll('[data-home="announcementInboxBtn"]').length===1;
   home.closeMore();const closing=homeMenu.getAnimations().length>0;await delay(280);
   const homeClosed=homeMenu.hidden;home.close();
   return {game,shortcuts,homeMenuCorrect,gameMenuCorrect,gameAnimating,homeAnimating,closing,homeClosed,menuGap:m.top-t.bottom,menuRight:m.right-t.right};
  });
  console.log(width,height,JSON.stringify(result));
  for(const list of [result.game,result.shortcuts]){
   assert(list.length>=6);
   for(const n of list){assert(Math.abs(n.w-list[0].w)<1&&Math.abs(n.h-list[0].h)<1&&Math.abs(n.w-n.h)<1,JSON.stringify(n));assert(Math.abs(n.iw/n.w-.9)<.01&&Math.abs(n.ih/n.h-.9)<.01&&Math.abs(n.cx)<1&&Math.abs(n.cy)<1,JSON.stringify(n));}
  }
  for(const key of ['homeMenuCorrect','gameMenuCorrect','gameAnimating','homeAnimating','closing','homeClosed'])assert(result[key],key);
  assert(Math.abs(result.menuGap-6)<1.1);assert(Math.abs(result.menuRight)<1.1);
 }
 console.log('PASS separate HUD More panels, animations and equal-size 90% icons');
}finally{await browser.close()}
