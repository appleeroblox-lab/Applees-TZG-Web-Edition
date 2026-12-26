// A non-modal panel keeps the rest of the interface usable during recovery.
export function flightWarning(){
 let panel,resume,observer,blur;
 function hide(){
  observer?.disconnect();
  blur?.remove();
  if(panel.hidePopover&&panel.matches(':popover-open'))panel.hidePopover();
  panel.hidden=true;
 }
 function present(){
  // Warp moves HUD sections offscreen. Use the non-modal top layer instead.
  let host=document.body;
  if(panel.showPopover){
   const modals=document.querySelectorAll('dialog:modal');
   host=modals[modals.length-1]||host;
  }
  if(!panel.showPopover){
   blur??=document.createElement('div');
   blur.className='flightWarningBlur';
   host.append(blur);
  }
  if(panel.parentNode!==host)host.append(panel);
  panel.hidden=false;
  if(panel.showPopover&&!panel.matches(':popover-open'))panel.showPopover();
 }
 function dismiss(){
  if(panel.hidden)return;
  hide();
  resume?.();
 }
 return (visible,retry)=>{
  resume=retry;
  if(!visible){if(panel)hide();return}
  if(!panel){
   panel=document.createElement('div');
   if(panel.showPopover)panel.setAttribute('popover','manual');
   panel.id='flightConnectionWarning';
   panel.setAttribute('role','alertdialog');
   panel.setAttribute('aria-labelledby','flightConnectionTitle');
   panel.setAttribute('aria-describedby','flightConnectionInfo');
   panel.innerHTML=`<div class="achievementHead">
    <h2 id="flightConnectionTitle">Unable to connect to server</h2>
    <button type="button" class="achievementClose" aria-label="Close connection warning"></button>
   </div>
   <div id="flightConnectionInfo">
    <p>We couldn't reach the flight server. Check your internet connection.</p>
    <p>If your internet provider blocks access to the server, try using a VPN.</p>
    <p>Close this message to retry up to three times. Once your connection is back, refresh the page.</p>
   </div>
   <button class="flightRefresh" type="button">Refresh Page</button>`;
   panel.querySelector('.achievementClose').onclick=dismiss;
   panel.querySelector('.flightRefresh').onclick=()=>location.reload();
   for(const type of ['pointerdown','touchstart','keydown','keyup'])panel.addEventListener(type,e=>{
    e.stopPropagation();
    if(e.key==='Escape')dismiss();
   });
   if(panel.showPopover)observer=new MutationObserver(present);
  }
  present();
  observer?.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 };
}
