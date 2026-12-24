import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
try{
 const page=await browser.newPage();
 const index=readFileSync('public/index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 await page.route('**/*',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({body:index,contentType:'text/html'});
  if(/^\/[a-zA-Z0-9_./-]+$/.test(path)&&existsSync('public'+path))return route.fulfill({path:'public'+path});
  return route.fulfill({status:404,body:''});
 });
 await page.goto('http://localhost/');
 await page.evaluate(async()=>{
  window.sg=await import('/singularity.js');
  document.getElementById('bootStatus').textContent='Preparing your flight…';
  document.getElementById('sourceProgress').style.width='50%';
  sg.installScanner();
 });
 assert.equal(await page.locator('.sgPercent').textContent(),'50%');
 const before=await page.locator('.sgTip').textContent();
 await page.waitForFunction(before=>document.querySelector('.sgTip').textContent!==before,before,{timeout:6500});
 for(const [width,height] of [[1536,704],[844,390],[640,320],[390,844],[320,568]]){
  await page.setViewportSize({width,height});
  for(const lang of ['en','my','fr','ja','th']){
   await page.evaluate(async lang=>{
    localStorage.setItem('tzg-language-v1',lang);
    const boot=document.getElementById('boot');boot.classList.add('hidden');await Promise.resolve();boot.classList.remove('hidden');
   },lang);
   const result=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const a=rect('.sgPercent'),b=rect('#bootStatus'),c=rect('.sgScan'),d=rect('.sgTip'),e=rect('.bootProgressTrack');
    return {ok:a.right<b.left&&b.right<c.left&&c.right<=innerWidth&&d.bottom<=innerHeight&&d.top>=e.bottom&&b.bottom<=e.top&&Math.abs(b.x+b.width/2-innerWidth/2)<2&&rect('.sgScan img').height>0,boxes:[a,b,c,d,e].map(r=>[r.x,r.y,r.width,r.height].map(Math.round))};
   });
   assert(result.ok,JSON.stringify({width,lang,...result}));
  }
 }
 await page.evaluate(()=>{
  window.calls=0;
  const account={client:{auth:{signOut:async()=>{calls++;return {}}}}};
  for(let count=1;count<=3;count++){
   try{sg.checkResponse(account,{singularity:{id:count,reason:'chat',count}})}catch{}
   if(!document.querySelector('dialog.sgWarning[open] strong').textContent.includes(count+'/3'))throw Error('warning');
   const modal=document.querySelector('dialog.sgWarning[open]');
   if(modal.querySelectorAll('.sgMarks b').length!==count||!!modal.querySelector('.sgX')!==(count<3)||modal.scrollWidth>modal.clientWidth)throw Error('Warning layout');
   if(count<3)document.querySelector('dialog.sgWarning[open]').close();
  }
  if(calls!==1)throw Error('logout');
 });
 console.log('PASS loading progress, tip rotation, 25 viewport/locale combinations and warning dialogs');
}finally{await browser.close()}
