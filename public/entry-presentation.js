import {installLoginMusic} from './sound.js?v=321.18';
const animate=async(node,frames,options)=>{
 if(!node?.animate)return;
 let timer;
 try{
  const timing={duration:650,easing:'cubic-bezier(.2,.8,.2,1)',...options};
  const animation=node.animate(frames,timing);
  await Promise.race([animation.finished,new Promise(resolve=>{timer=setTimeout(resolve,timing.duration+(timing.delay||0)+250)})]);
  if(animation.playState!=='finished')animation.cancel();
 }catch{}finally{clearTimeout(timer)}
};
export function installEntryPresentation(root){
 if(root.entryPresentation)return root.entryPresentation;
 const doc=root.ownerDocument,win=doc.defaultView||globalThis.window;
 const options=()=>[...root.querySelectorAll('.entryMethods button')],title=()=>root.querySelector('.entryWelcome h1');
 const reduced=()=>win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const welcome=()=>{if(root.dataset.resources||reduced())return;for(const [i,node]of options().entries())animate(node,[{transform:'translateY(60px)',opacity:0},{transform:'translateY(0)',opacity:1}],{delay:i*90});animate(title(),[{transform:'scale(0)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:800})};
 const leave=async()=>{if(reduced())return;const nodes=root.dataset.entry==='welcome'?options():[root.querySelector('.accountCard')];await Promise.all([...nodes.map(node=>animate(node,[{transform:'translateY(0)',opacity:1},{transform:'translateY(65px)',opacity:0}])),animate(title(),[{transform:'scale(1)'},{transform:'scale(0)'}])])};
 const revealLoading=()=>{const boot=doc.getElementById('boot');boot?.classList.remove('hidden','ready');if(reduced())return Promise.resolve();return Promise.all([animate(boot?.querySelector('.bootTitle'),[{transform:'translateY(60px)',opacity:0},{transform:'translateY(0)',opacity:1}]),animate(boot?.querySelector('.bootProgressRow'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}])])};
 // Reveal the departure screen before releasing the login backdrop, with no black frame.
 const startLoading=async()=>{if(root.dataset.preload==='true')doc.body.classList.add('authenticatedBoot');const entrance=revealLoading();root.hidden=true;await entrance};
 let loading=false;
 const load=async(task,{guest=false,keepGateHidden=false}={})=>{if(loading)return;
  // A bootstrap already owns #boot. Account initialization must not reset or hide it.
  if(win?.__loadingSources&&doc.body.classList.contains('authenticatedBoot')){root.hidden=true;return task(()=>{})}
  loading=true;const boot=doc.getElementById('boot'),bar=doc.getElementById('sourceProgress'),text=doc.getElementById('sourcePercent');let previousHidden=root.hidden,completed=false;const launch=doc.getElementById('launchBtn'),wasDisabled=launch?.disabled;try{if(boot){doc.getElementById('bootStatus').textContent=guest?'Preparing guest flight…':'Signing in…';doc.getElementById('sourceDetail').textContent=guest?'Preparing your ship and world':'Loading your account and saved progress';doc.getElementById('launchBtn').disabled=true}const update=p=>{if(bar)bar.style.width=p+'%';if(text)text.textContent=(p===100?'Ready':'Preparing')+' · '+p+'%'};update(0);await startLoading();await task(update);update(100);completed=true}finally{boot?.classList.add('hidden');if(launch)launch.disabled=wasDisabled;root.hidden=completed&&keepGateHidden?true:previousHidden;loading=false}};
 if(win?.MutationObserver){let visible=false;const observer=new win.MutationObserver(()=>{const next=!root.hidden&&root.dataset.entry==='welcome';if(next&&!visible)welcome();visible=next});observer.observe(root,{attributes:true,attributeFilter:['hidden','data-entry']});}
 if(win?.requestAnimationFrame){installLoginMusic(root);import('./entry-backdrop.js?v=207').then(({installEntryBackdrop})=>installEntryBackdrop(root)).catch(()=>{});const intro=doc.getElementById('startupIntro');if(intro&&win.MutationObserver){const watcher=new win.MutationObserver(()=>{if(!intro.isConnected){watcher.disconnect();if(!root.hidden)welcome()}});watcher.observe(doc.body,{childList:true})}else welcome()}
 return root.entryPresentation={welcome,leave,load,revealLoading,startLoading};
}

