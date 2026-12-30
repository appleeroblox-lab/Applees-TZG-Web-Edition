import {menuMotion} from './menu-motion.js?v=187';
import {writeUI} from './localization.js?v=187';
import {STUDIO_SITE,resolveAndroidDownload} from './event-broadcast-download.js?v=332';

const artwork=()=>`<span class="eventBroadcastArtwork" translate="no"><img src="./images/event-broadcast-venus.webp?v=332" alt=""><span class="eventBroadcastArtworkText"><span>The Zero Gravity</span><span>Mobile Edition</span><span>Development</span></span></span>`;

export function installEventBroadcast(home,{resolveDownload=resolveAndroidDownload,openDownload=url=>window.location.assign(url)}={}){
 const inventory=home.root.querySelector('.homeLinks [data-home="inventoryBtn"]');
 if(!inventory)return null;
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='./event-broadcast.css?v=332';document.head.append(sheet);
 const panel=document.createElement('button');
 panel.type='button';panel.className='eventBroadcastPanel';panel.setAttribute('aria-haspopup','dialog');panel.setAttribute('aria-controls','eventBroadcastDialog');
 panel.innerHTML=`<span class="eventBroadcastPanelTitle"><span>Event Broadcast</span><span class="eventBroadcastChevron" aria-hidden="true">›</span></span>${artwork()}`;
 inventory.after(panel);
 const dialog=document.createElement('dialog');
 dialog.id='eventBroadcastDialog';dialog.setAttribute('aria-labelledby','eventBroadcastTitle');
 dialog.innerHTML=`<header class="achievementHead eventBroadcastHead"><h2 id="eventBroadcastTitle">Event Broadcast</h2><button type="button" class="achievementClose eventBroadcastClose" aria-label="Close" autofocus>×</button></header>
 <div class="eventBroadcastBody">${artwork()}<p class="eventBroadcastAnnouncement">The Zero Gravity Mobile Edition development build is now available for Android!</p><p class="eventBroadcastDescription">Download the app and experience The Zero Gravity on mobile. Please note that the game is still in early development, and some features may be incomplete or contain bugs.</p></div>
 <div class="eventBroadcastFooter"><p class="eventBroadcastStatus" role="status" aria-live="polite" hidden></p><div class="eventBroadcastActions"><button type="button" class="eventBroadcastInstant">Download Instantly</button><button type="button" class="eventBroadcastWebsite">Download from Website</button></div></div>`;
 document.body.append(dialog);
 const instant=dialog.querySelector('.eventBroadcastInstant'),status=dialog.querySelector('.eventBroadcastStatus');
 let request=null,closing=false;
 const cancel=()=>{request?.abort();request=null;instant.disabled=false;status.hidden=true;writeUI(status,'');};
 const close=(immediate=false)=>{
  cancel();if(!dialog.open)return;
  if(immediate){closing=false;dialog.close();return}
  if(closing)return;closing=true;menuMotion(dialog,false,()=>{closing=false;if(dialog.open)dialog.close()},'scale');
 };
 panel.addEventListener('click',()=>{
  if(!home.active||home.busy||home.customizing||dialog.open)return;
  home.closeMore?.();home.clearInputs?.();cancel();closing=false;dialog.showModal();menuMotion(dialog,true,()=>{},'scale');
 });
 dialog.querySelector('.eventBroadcastClose').addEventListener('click',()=>close());
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('close',()=>{cancel();closing=false});
 dialog.querySelector('.eventBroadcastWebsite').addEventListener('click',()=>window.open(STUDIO_SITE,'_blank','noopener,noreferrer'));
 instant.addEventListener('click',async()=>{
  if(request||closing||!dialog.open)return;
  const controller=new AbortController();request=controller;instant.disabled=true;status.hidden=false;writeUI(status,'Checking the latest Android build…');
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const url=await resolveDownload({signal:controller.signal});
   if(request!==controller||!dialog.open||closing)return;
   openDownload(url);status.hidden=true;
  }catch{
   if(request!==controller||!dialog.open||closing)return;
   writeUI(status,'The Android download is currently unavailable. Please try again or visit the official website.');
  }finally{
   clearTimeout(timer);if(request===controller){request=null;instant.disabled=false}
  }
 });
 return {panel,dialog,close};
}
