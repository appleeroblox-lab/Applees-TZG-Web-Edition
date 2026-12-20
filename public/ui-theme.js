// Keep icon-only controls square, including controls added by chat and menus.
export function installUITheme(doc=document){
 const mark=button=>{let text=(button.textContent||'').trim();if(/^[Xx×✕✖]$/.test(text)&&button.matches('[data-close],[aria-label^="Close" i],[id*="Close"],[id*="close"]')){const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg'),path=doc.createElementNS('http://www.w3.org/2000/svg','path');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('width','24');icon.setAttribute('height','24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');path.setAttribute('d','M6 6 18 18M18 6 6 18');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2.5');path.setAttribute('stroke-linecap','round');icon.append(path);button.replaceChildren(icon);if(!button.hasAttribute('aria-label'))button.setAttribute('aria-label','Close');text=''}const iconOnly=(!text&&!!button.querySelector('img,svg'))||(/^[^\p{L}\p{N}]{1,3}$/u.test(text)&&text.length<5);button.toggleAttribute('data-icon-only',iconOnly&&!button.closest('#flightPad,#flightRight,#walkTouch,#touchControls,.emojiPicker,.gifGallery'))};
 const surface=node=>{if(['accountGate','boot','mapDialog','settingsShield'].includes(node.id))return;const style=doc.defaultView?.getComputedStyle?.(node);if(!style)return;const color=style.backgroundColor||'',transparent=!color||color==='transparent'||/rgba\([^)]*,\s*0(?:\.0+)?\s*\)/.test(color);let alpha=transparent?0:(color.startsWith('rgba')?parseFloat(color.split(',').at(-1)):1);if(!alpha&&style.backgroundImage&&style.backgroundImage!=='none'){const stops=[...style.backgroundImage.matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map(m=>+m[1]);alpha=stops.length?Math.max(...stops):1}node.toggleAttribute('data-ui-surface',alpha>.06&&style.opacity!=='0');node.style.setProperty('--ui-alpha',String(alpha))};
 const scan=node=>{if(node.nodeType!==1)return;if(node.matches('button'))mark(node);node.querySelectorAll('button').forEach(mark);const selector='header,nav,[class*=Head],[class*=head],button,input,select,textarea,dialog,[role=dialog],.glass,.dialogHead,.journeyHead,.chatHeader,.friendsHeader,.settingsSection,.gameSelectTrigger,#accountTabs,#accountPageTabs,#utilityMenu,#chatPanel,#friendsPanel,#dailyRewards';if(node.matches(selector))surface(node);node.querySelectorAll(selector).forEach(surface)};scan(doc.body);const account=doc.getElementById('accountBtn'),resize=()=>{const rect=account?.getBoundingClientRect();if(rect)doc.body.style.setProperty('--main-action-size',Math.max(32,rect.height||rect.width||40)+'px')};resize();const Resize=doc.defaultView?.ResizeObserver||globalThis.ResizeObserver;const sizes=Resize&&account?new Resize(resize):null;sizes?.observe(account);doc.defaultView?.addEventListener?.('resize',resize);
 const stopTextMotion=installTextOverflowMotion(doc);
 const Observer=doc.defaultView?.MutationObserver||globalThis.MutationObserver;if(!Observer)return stopTextMotion;const observer=new Observer(records=>{for(const record of records){const button=record.target.nodeType===1?record.target.closest('button'):record.target.parentElement?.closest('button');if(button)mark(button);for(const node of record.addedNodes)scan(node)}});observer.observe(doc.body,{childList:true,subtree:true,characterData:true});return ()=>{stopTextMotion();observer.disconnect();sizes?.disconnect();doc.defaultView?.removeEventListener?.('resize',resize)};
}

// Scroll only overflowing, single-line text labels. No text or DOM children
// are duplicated, so live label updates, accessibility and click handlers stay intact.
export function installTextOverflowMotion(doc=document){
 const win=doc.defaultView;
 if(!win?.requestAnimationFrame||!win.ResizeObserver||!win.MutationObserver)return ()=>{};
 const selector='span,strong,b,small,label,h1,h2,h3,h4,h5,h6,p,button,div,output,td,th,li,a';
 const excluded='input,textarea,select,option,pre,code,script,style,svg,canvas,[contenteditable]:not([contenteditable=false]),[role=textbox]';
 const tracked=new Set(),pending=new Set(),active=new Map();
 const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 let checkFrame=0,animationFrame=0,stopped=false;
 const resize=new win.ResizeObserver(entries=>{for(const {target} of entries)queue(target)});
 function clear(el){const wasActive=active.delete(el);if(wasActive||el.hasAttribute('data-text-marquee')){el.removeAttribute('data-text-marquee');el.scrollLeft=0}}
 function untrack(el){clear(el);if(tracked.delete(el))resize.unobserve(el);pending.delete(el)}
 function eligible(el){return el?.nodeType===1&&el.matches(selector)&&!el.children.length&&!!el.textContent.trim()&&!el.closest(excluded)}
 function queue(el){
  if(stopped||!el?.matches)return;
  if(eligible(el)){if(!tracked.has(el)){tracked.add(el);resize.observe(el)}pending.add(el)}
  else if(tracked.has(el))untrack(el);
  if(pending.size&&!checkFrame)checkFrame=win.requestAnimationFrame(measure);
 }
 function scan(root){if(root?.nodeType!==1)return;queue(root);root.querySelectorAll(selector).forEach(queue)}
 function measure(now){
  checkFrame=0;
  for(const el of pending){
   if(!el.isConnected||!eligible(el)){untrack(el);continue}
   const width=el.clientWidth;
   if(reduced?.matches||!width||el.scrollWidth<=width+1){clear(el);continue}
   const css=win.getComputedStyle(el);
   // Leave wrapping paragraphs and native scroll containers unchanged.
   if(!['nowrap','pre','pre-line'].includes(css.whiteSpace)&&css.textOverflow!=='ellipsis'){clear(el);continue}
   if(css.whiteSpace==='pre-line'||css.overflowX==='auto'||css.overflowX==='scroll'||css.direction==='rtl'){clear(el);continue}
   el.setAttribute('data-text-marquee','');
   const distance=el.scrollWidth-el.clientWidth;
   if(distance<=1){clear(el);continue}
   const text=el.textContent,old=active.get(el);
   // A changing timer can keep its animation phase when its width stays similar.
   // Reset a genuinely new label or a major resize to the beginning.
   if(!old||Math.abs(old.distance-distance)>4){
    active.set(el,{distance,start:now,text});el.scrollLeft=0;
   }else{old.distance=distance;old.text=text}
  }
  pending.clear();
  if(active.size&&!animationFrame)animationFrame=win.requestAnimationFrame(animate);
 }
 function animate(now){
  animationFrame=0;
  for(const [el,state] of active){
   if(!el.isConnected||!el.clientWidth||doc.hidden||reduced?.matches){if(!el.isConnected)untrack(el);else if(reduced?.matches)clear(el);continue}
   // Medium speed, with a short pause at each endpoint and a smooth reversal.
   const travel=Math.max(900,state.distance/28*1000),pause=650,half=travel+pause;
   const phase=(now-state.start)%(half*2),returning=phase>=half;
   const t=Math.min(1,Math.max(0,((phase%half)-pause)/travel));
   const ramp=.12;
   const progress=t<ramp?t*t/(2*ramp):t>1-ramp?1-ramp-(1-t)*(1-t)/(2*ramp):t-ramp/2;
   const linear=Math.min(1,Math.max(0,progress/(1-ramp)));
   el.scrollLeft=state.distance*(returning?1-linear:linear);
  }
  if(active.size&&!doc.hidden)animationFrame=win.requestAnimationFrame(animate);
 }
 const observer=new win.MutationObserver(records=>{
  for(const rec of records){
   if(rec.type==='attributes'){scan(rec.target);continue}
   const el=rec.target.nodeType===1?rec.target:rec.target.parentElement;
   queue(el);
   for(const n of rec.addedNodes||[])scan(n);
   for(const n of rec.removedNodes||[])if(n.nodeType===1&&!n.isConnected){untrack(n);n.querySelectorAll(selector).forEach(untrack)}
  }
 });
 const recheck=()=>{for(const el of tracked)queue(el);if(active.size&&!animationFrame&&!doc.hidden)animationFrame=win.requestAnimationFrame(animate)};
 scan(doc.body);observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','open']});
 doc.fonts?.ready.then(recheck);reduced?.addEventListener?.('change',recheck);doc.addEventListener('visibilitychange',recheck);
 return ()=>{stopped=true;observer.disconnect();resize.disconnect();win.cancelAnimationFrame(checkFrame);win.cancelAnimationFrame(animationFrame);for(const el of active.keys())clear(el);tracked.clear();pending.clear();reduced?.removeEventListener?.('change',recheck);doc.removeEventListener('visibilitychange',recheck)};
}
