import {gameLifecycle} from './game-lifecycle.js?v=290';

const intros=new WeakMap();
export function playStartupIntro({doc=document,beforeReveal=()=>{},landscape}={}){
 if(!intros.has(doc))intros.set(doc,run(doc,landscape,beforeReveal));
 return intros.get(doc);
}

async function run(doc,landscape,beforeReveal){
 const root=doc.getElementById('startupIntro');
 const logo=root?.querySelector('img');
 let unsubscribe,unrotate,deadline;
 try{
  if(root&&logo&&doc.fonts){
   // Never hold up authentication indefinitely on a missing or stalled asset.
   const assets=Promise.all([doc.fonts.load('400 48px "Fredoka One"'),logo.decode()]);
   const ready=await Promise.race([assets,new Promise(resolve=>{deadline=setTimeout(resolve,4000)})]);
   clearTimeout(deadline);
   if(ready?.[0].length&&root.isConnected){
    const life=gameLifecycle(doc.defaultView,doc);
    const sync=()=>root.toggleAttribute('data-paused',!life.active()||!!landscape&&!landscape.isLandscape());
    unsubscribe=life.subscribe(sync);
    unrotate=landscape?.onChange(sync);
    sync();
    for(const group of root.children){
     group.classList.add('playing');
     await Promise.all(group.getAnimations().map(animation=>animation.finished));
     group.classList.remove('playing');
    }
   }
  }
 }catch(error){
  console.warn('Startup animation unavailable',error);
 }finally{
  clearTimeout(deadline);
  unsubscribe?.();
  unrotate?.();
  root?.remove();
 }
 beforeReveal();
}
