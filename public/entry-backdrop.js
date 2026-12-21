export const ENTRY_MAX_ANGLE=.095;

// Keep the login composition in screen-height units, including very wide displays.
export function entryLayout(aspect){
 const earthDiameter=Math.min(.90,aspect*.86);
 return {
  earth:{x:.025+earthDiameter/(2*aspect),y:.50,diameter:earthDiameter},
  moon:{x:1.015,y:.216,diameter:.185},
  sun:{x:.685,y:.217,diameter:.17},
  ship:{x:.745,y:.64,width:Math.min(.45*aspect,.86),height:.32}
 };
}
export function entryBackdropHost(root){return !root.hidden?root:null}
export function dragAngle(start,dx,dy){
 const clamp=n=>Math.max(-ENTRY_MAX_ANGLE,Math.min(ENTRY_MAX_ANGLE,n));
 return {x:clamp(start.x+dx*.00065),y:clamp(start.y+dy*.00065)};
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
   const {createLoginScene}=await import('./login-space-scene.js?v=321.11');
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
