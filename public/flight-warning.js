// A non-modal panel keeps the rest of the interface usable during recovery.
export function flightWarning(){
 let panel,resume;
 function dismiss(){
  if(panel.hidden)return;
  panel.hidden=true;
  resume?.();
 }
 return (visible,retry)=>{
  resume=retry;
  if(!visible){if(panel)panel.hidden=true;return}
  if(!panel){
   panel=document.createElement('section');
   panel.id='flightConnectionWarning';
   panel.setAttribute('role','alertdialog');
   panel.setAttribute('aria-labelledby','flightConnectionTitle');
   panel.setAttribute('aria-describedby','flightConnectionInfo');
   panel.innerHTML=`<header class="achievementHead">
    <h2 id="flightConnectionTitle">Unable to connect to server</h2>
    <button type="button" class="achievementClose" aria-label="Close"></button>
   </header>
   <div id="flightConnectionInfo">
    <p>We couldn't reach the flight server. Check your internet connection.</p>
    <p>If your internet provider blocks access to the server, try using a VPN.</p>
    <p>Close this message to retry. Once your connection is back, refresh the page.</p>
   </div>
   <button class="flightRefresh" type="button">Refresh Page</button>`;
   panel.querySelector('.achievementClose').onclick=dismiss;
   panel.querySelector('.flightRefresh').onclick=()=>location.reload();
   for(const type of ['pointerdown','touchstart','keydown','keyup'])panel.addEventListener(type,e=>{
    e.stopPropagation();
    if(e.key==='Escape')dismiss();
   });
   document.body.append(panel);
  }
  panel.hidden=false;
 };
}
