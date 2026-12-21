export const ENTRY_MAX_ANGLE=.042;
export const ENTRY_EARTH_GAP=.004,ENTRY_ATMOSPHERE_RADIUS=1.045;
export const ENTRY_DEPTHS=Object.freeze({earth:0,moon:-24,sun:-1800,ship:22.2});

// Keep the login composition in screen-height units, including very wide displays.
export function entryLayout(aspect){
 const earthDiameter=Math.min(.94,aspect*.86);
 return {
  earth:{x:ENTRY_EARTH_GAP+earthDiameter/(2*aspect),y:.50,diameter:earthDiameter},
  moon:{x:1.015,y:.216,diameter:.185},
  sun:{x:.685,y:.217,diameter:.075},
  ship:{x:.745,y:.64,width:Math.min(.45*aspect,.92),height:.47}
 };
}
export function entryBackdropHost(root){return !root.hidden?root:null}
export function dragAngle(start,dx,dy){
 const clamp=n=>Math.max(-ENTRY_MAX_ANGLE,Math.min(ENTRY_MAX_ANGLE,n));
 return {x:clamp(start.x+dx*.00036),y:clamp(start.y+dy*.00036)};
}
export function entryCameraStep(current,target,dt,dragging){
 const ease=1-Math.exp(-(dragging?6:4)*Math.max(0,dt));
 return {x:current.x+(target.x-current.x)*ease,y:current.y+(target.y-current.y)*ease};
}
export function installEntryBackdrop(root){
 if(root.entryBackdropController)return root.entryBackdropController;
 const doc=root.ownerDocument,win=doc.defaultView;
 let backdrop=null,pending=false,closed=false;
 // Create the renderer only while the account gate is visible. A rejected sign-in
 // or a later sign-out can reopen the same gate and recreate it independently.
 const sync=async()=>{
  if(closed)return;
  if(!entryBackdropHost(root)){
   backdrop?.dispose();backdrop=null;return;
  }
  if(backdrop||pending)return;
  pending=true;
  try{
   const {createLoginScene}=await import('./login-space-scene.js?v=321.16');
   if(!closed&&entryBackdropHost(root))backdrop=createLoginScene(root);
  }catch(error){console.warn('Login space scene unavailable',error)}
  finally{pending=false;}
 };
 const observer=new win.MutationObserver(sync);
 observer.observe(root,{attributes:true,attributeFilter:['hidden']});
 const close=event=>{if(event.persisted)return;closed=true;observer.disconnect();backdrop?.dispose();backdrop=null;win.removeEventListener('pagehide',close)};
 win.addEventListener('pagehide',close);
 sync();
 return root.entryBackdropController={sync};
}
