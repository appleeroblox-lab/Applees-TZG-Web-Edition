import {showMenu,closeMenuDialog,menuVisible} from './menu-motion.js?v=187';
import {ACHIEVEMENTS,RARITIES} from './achievement-catalog.js?v=174';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const rarityOrder=Object.keys(RARITIES);
const sortedAchievements=[...ACHIEVEMENTS].sort((a,b)=>rarityOrder.indexOf(a.rarity)-rarityOrder.indexOf(b.rarity)||a.id.localeCompare(b.id));
const progressEvents=new Set(['tzg_player_save','tzg_system_unlock','tzg_social_action','tzg_social_create','tzg_social_group','tzg_social_public_join','tzg_exploration_event']);
const button=(text,fn)=>{const n=el('button','',text);n.type='button';n.onclick=fn;return n};
function achievementIcon(a){const n=el('span','achievementIcon');n.setAttribute('aria-hidden','true');n.style.setProperty('--achievement-icon',`url(icons/${['rocket_launch','route','public','pan_tool','settings','gift','achievement','group'][Math.floor((+a.id-1)/10)]}.svg)`);return n}
const sections={
 Exploration:['Warp & Space Travel','Planetary Exploration'],
 Gameplay:['Flight & Piloting','Mining & Resources','Crafting & Inventory'],
 Progression:['Economy & Trading','XP & Leveling'],
 Special:['Social & Loyalty']
};
const groups=new Map([['All',sortedAchievements],...Object.entries(sections).map(([label,types])=>[label,sortedAchievements.filter(a=>types.includes(a.category))])]);
const fmt=n=>n.toLocaleString('en-US');
function reward(type,amount){
 const span=el('span','awardCoin'),img=el('img');
 img.src='icons/currency/'+type.toLowerCase()+'.png?v=96';img.alt='';
 span.append(img,document.createTextNode(fmt(amount)+' '+type));return span;
}
export class Achievements{
 constructor({account,sound,anchor=document.querySelector('#gameTop nav')}){
  Object.assign(this,{account,sound,anchor});this.rows=new Map();this.queue=[];this.epoch=0;this.error='';this.playing=false;
  const css=el('link');css.rel='stylesheet';css.href='./achievements.css?v=321.6';document.head.append(css);
  this.trigger=button('',()=>menuVisible(this.root)?this.close():this.open());this.trigger.id='achievementsBtn';const trophy=el('img','uiIcon');trophy.src='icons/achievement.svg';trophy.alt='';this.trigger.append(trophy);this.trigger.title='Achievements';this.trigger.setAttribute('aria-label','Achievements');this.trigger.setAttribute('aria-haspopup','dialog');this.trigger.setAttribute('aria-expanded','false');const accountButton=document.getElementById('accountBtn');accountButton.after(this.trigger);this.trigger.className=accountButton.className;const sizeButton=()=>{const box=accountButton.getBoundingClientRect();if(box.width&&box.height){for(const key of ['width','min-width','max-width'])this.trigger.style.setProperty(key,box.width+'px','important');for(const key of ['height','min-height','max-height'])this.trigger.style.setProperty(key,box.height+'px','important')}};this.buttonObserver=new ResizeObserver(sizeButton);this.buttonObserver.observe(accountButton);sizeButton();
  this.root=el('dialog');this.root.id='achievementsMenu';this.root.setAttribute('aria-label','Achievements');
  const head=el('div','achievementHead');head.append(el('h2','','Achievements'));const close=button('×',()=>this.close());close.className='achievementClose';close.setAttribute('aria-label','Close achievements');head.append(close);
  this.summary=el('p','achievementSummary');this.total=el('small','awardTotal');
  const sum=key=>fmt(ACHIEVEMENTS.reduce((n,a)=>n+a[key],0));
  this.total.append(el('span','','Lifetime Rewards'),el('span','',sum('fp')+' FP · '+sum('rc')+' RC'));
  this.overall=el('div','awardMeter');this.overall.append(el('i'));
  const stats=el('div','awardStats'),left=el('div');left.append(this.summary,this.overall);stats.append(left,this.total);
  this.category='All';this.side=el('nav','awardSide');this.side.setAttribute('aria-label','Achievement categories');
  for(const [label,items] of groups){
   const b=button(label,()=>{this.category=label;this.list.scrollTop=0;this.draw()});
   b.dataset.category=label;b.append(el('span','',items.length));this.side.append(b);
  }
  this.hud=el('aside','awardHud');this.hud.hidden=true;document.body.append(this.hud);
  this.pins=new Set();this.owner=null;
  window.addEventListener('tzg-signed-out',()=>{this.playing=false;this.reset();this.hud.hidden=true});
  window.addEventListener('tzg-home-ready',()=>{this.playing=false;this.hud.hidden=true});
  this.status=el('p','achievementStatus');this.status.setAttribute('role','status');this.retry=button('Retry',()=>{this.refresh();window.dispatchEvent(new Event('tzg-achievement-retry'))});this.retry.hidden=true;
  const tools=el('div','achievementTools');this.search=el('input');this.search.type='search';this.search.placeholder='Search achievements…';this.search.setAttribute('aria-label','Search achievements');this.search.oninput=()=>this.draw();
  this.filter=el('select');this.filter.setAttribute('aria-label','Achievement rarity');for(const rarity of ['All',...Object.keys(RARITIES)]){const opt=el('option','',rarity==='All'?'Rarity: All':rarity);opt.value=rarity;this.filter.append(opt)}this.filter.onchange=()=>this.draw();tools.append(this.search,this.filter);
  this.list=el('div','achievementList');this.list.tabIndex=0;this.list.setAttribute('aria-label','Achievement list');const layout=el('div','awardLayout'),main=el('div','awardMain'),notice=el('div','awardNotice');notice.append(this.status,this.retry);main.append(tools,this.list);layout.append(this.side,main);this.root.append(head,stats,notice,layout);document.body.append(this.root);
  this.root.addEventListener('cancel',e=>{e.preventDefault();this.close()});this.root.addEventListener('click',e=>{const r=this.trigger.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){e.preventDefault();this.close()}});
  this.root.addEventListener('close',()=>this.trigger.setAttribute('aria-expanded',String(this.root.open)));
  for(const event of ['keydown','keyup','pointerdown','pointerup','wheel'])this.root.addEventListener(event,e=>e.stopPropagation());
  const rpc=account.rpc.bind(account);account.rpc=async(name,args)=>{const result=await rpc(name,args);if(progressEvents.has(name))this.schedule();return result};
  window.addEventListener('tzg-signed-in',()=>{this.reset();this.refresh()});window.addEventListener('tzg-guest-start',()=>{this.reset();this.draw()});window.addEventListener('tzg-play',()=>{this.playing=true;this.refresh();this.nextToast()});window.addEventListener('online',()=>this.refresh());window.addEventListener('tzg-member-continue',()=>this.refresh());
  this.timer=setInterval(()=>{if(!document.hidden&&this.playing)this.refresh()},15000);this.timer.unref?.();
  this.observer=new MutationObserver(records=>{for(const record of records){const n=record.target;if(n.tagName==='DIALOG'&&n.open&&n.matches(':modal'))this.topModal=n;else if(n===this.topModal&&!n.open)this.topModal=null}if(this.toast)this.layerToast()});this.observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  this.draw();
 }
 member(){return !!(this.account.ready&&!this.account.guest&&this.account.loadedId)}
 reset(){this.epoch++;this.owner=null;this.rows.clear();this.queue=[];this.dismissToast();this.error='';this.draw()}
 schedule(){clearTimeout(this.refreshTimer);this.refreshTimer=setTimeout(()=>this.refresh(),300);this.refreshTimer.unref?.()}
 async refresh(){
  if(!this.member())return;if(this.busy){this.refreshAgain=true;return}const epoch=this.epoch,id=this.account.loadedId;this.busy=true;
  const current=()=>epoch===this.epoch&&id===this.account.loadedId&&this.member();
  try{
   const state=await this.account.rpc('tzg_achievement_state');if(!current())return;this.rows=new Map(state.map(row=>[row.id,row]));this.error='';this.draw();
   if(this.playing&&this.account.gate?.hidden){const notices=await this.account.rpc('tzg_achievement_notices');if(!current())return;for(const id of notices)if(!this.queue.includes(id)&&this.toastId!==id)this.queue.push(id);this.nextToast()}
   if(state.some(r=>r.completed_at&&!r.claimed_at)||this.account.cloud?.externalPending?.name==='tzg_achievement_claim'){
    if(this.account.cloud?.externalRunning)return;
    const result=await this.account.cloud.serverMutation('tzg_achievement_claim',{p_kind:'achievements',p_body:null},(state,before)=>{if(current())this.account.applyReward(state.fp-before.fp,state.rc-before.rc)});
    if(!current())return;for(const id of result.ids||[]){const row=this.rows.get(id);if(row){row.claimed_at=new Date().toISOString();row.completed_at??=row.claimed_at;row.progress=row.target}}this.draw();
   }
  }catch(e){if(current()){this.error=e.message||'Achievements could not sync. Retry when connected.';this.draw()}}finally{this.busy=false;if(this.refreshAgain){this.refreshAgain=false;this.schedule()}}
 }
 open(id){if(id&&this.root.open)this.root.close();if(!this.root.open){this.root.show()}showMenu(this.root);this.topModal=this.root;this.trigger.setAttribute('aria-expanded','true');if(id){this.search.value='';this.filter.value='All';this.category='All';this.draw();requestAnimationFrame(()=>{const card=this.list.querySelector('[data-achievement="'+id+'"]');card?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});card?.classList.add('achievementFocus');setTimeout(()=>card?.classList.remove('achievementFocus'),2500)})}else{if(this.owner!==(this.member()?this.account.loadedId:null)||!this.filterKey)this.draw();clearTimeout(this.openRefreshTimer);this.openRefreshTimer=setTimeout(()=>{if(menuVisible(this.root))this.refresh()},270);this.openRefreshTimer.unref?.()}this.layerToast()}
 close(){clearTimeout(this.openRefreshTimer);closeMenuDialog(this.root);this.trigger.setAttribute('aria-expanded','false')}
 savePins(){
  if(this.owner&&this.member()&&this.owner===this.account.loadedId){
   try{localStorage.setItem('tzg-pins:'+this.owner,JSON.stringify([...this.pins]))}catch{}
  }
 }
 draw(){
  const member=this.member(),owner=member?this.account.loadedId:null;
  if(this.owner!==owner){
   this.owner=owner;this.pins.clear();
   if(owner)try{
    const ids=JSON.parse(localStorage.getItem('tzg-pins:'+owner)||'[]');
    if(Array.isArray(ids))for(const a of ACHIEVEMENTS)if(ids.includes(a.id))this.pins.add(a.id);
   }catch{}
  }
  let count=0,changed=false;
  for(const row of this.rows.values())if(row.completed_at||row.claimed_at){
   count++;if(this.pins.delete(row.id))changed=true;
  }
  if(changed)this.savePins();
  const tracked=sortedAchievements.filter(a=>this.pins.has(a.id));
  const signature=JSON.stringify(tracked.map(a=>[a.id,this.rows.get(a.id)?.progress,this.rows.get(a.id)?.target]));
  if(signature!==this.hudKey){
   this.hudKey=signature;this.hud.replaceChildren();
   for(const a of tracked){
    const r=this.rows.get(a.id);
    this.hud.append(el('div','',a.name+' · '+fmt(r?.progress||0)+' / '+fmt(r?.target||a.target)));
   }
  }
  this.hud.hidden=!member||!this.playing||!tracked.length;
  const percent=count/ACHIEVEMENTS.length*100;
  this.summary.textContent=count+' / '+ACHIEVEMENTS.length+' completed · '+Math.round(percent)+'%';
  this.overall.firstChild.style.width=percent+'%';
  this.status.textContent=!member?'Sign in to earn and track. Guests can browse only.':this.error||this.trackingError||'';
  this.retry.hidden=!member||!(this.error||this.trackingError);
  this.status.parentElement.hidden=!this.status.textContent;
  for(const b of this.side.children)b.setAttribute('aria-pressed',String(b.dataset.category===this.category));
  const query=this.search.value.trim().toLowerCase(),rarity=this.filter.value;
  this.cards??=new Map();
  const key=JSON.stringify([this.category,query,rarity]),reset=key!==this.filterKey;
  this.filterKey=key;
  if(reset){this.list.replaceChildren();this.list.scrollTop=0}
  for(const a of groups.get(this.category)){
   if(query&&!((a.name+' '+a.requirement).toLowerCase().includes(query))||rarity!=='All'&&rarity!==a.rarity)continue;
   let item=this.cards.get(a.id);
   if(!item){
    const card=el('article','achievementCard'),info=el('div','achievementInfo'),meta=el('div','achievementMeta'),right=el('div','awardAction');
    card.dataset.achievement=a.id;card.style.setProperty('--rarity',RARITIES[a.rarity]);
    meta.append(el('span','achievementRarity',a.rarity),reward('FP',a.fp),reward('RC',a.rc));
    const progress=el('progress'),label=el('small','achievementCount');
    progress.setAttribute('aria-label',a.name+' progress');
    info.append(el('strong','achievementName',a.name),el('small','achievementRequirement',a.requirement),meta,progress);
    const action=button('',()=>{
     const row=this.rows.get(a.id);
     if(!this.member()||this.owner!==this.account.loadedId||row?.completed_at||row?.claimed_at)return;
     if(!this.pins.delete(a.id))this.pins.add(a.id);
     this.savePins();this.draw();
    });
    right.append(label,action);card.append(achievementIcon(a),info,right);
    item={card,progress,label,action};this.cards.set(a.id,item);
   }
   const {card,progress,label,action}=item,row=member?this.rows.get(a.id):null;
   const done=!!(row?.completed_at||row?.claimed_at),pinned=this.pins.has(a.id);
   const state=JSON.stringify([member,row?.progress,row?.target,done,!!row?.claimed_at,pinned]);
   if(item.state!==state){
    item.state=state;progress.max=row?.target||a.target;progress.value=done?progress.max:row?.progress||0;
    label.textContent=fmt(progress.value)+' / '+fmt(progress.max);
    action.textContent=row?.claimed_at?'Claimed':done?'Claiming…':pinned?'Untrack':'Track';
    action.disabled=!member||done;action.className=done?'done':'';
    action.setAttribute('aria-label',a.name+': '+action.textContent);
    action.setAttribute('aria-pressed',String(pinned));
   }
   if(reset)this.list.append(card);
  }
  if(!this.list.children.length)this.list.append(el('p','','No matching achievements.'));
 }
 async playSound(){
  const toast=this.toast,s=this.sound;if(!s?.enabled||!s.unlocked||!s.active||!s.context||s.context.state!=='running'||s.volume<=0)return;
  try{const epoch=s.epoch,buffer=await s.loadBuffer('sounds/achievement-unlocked.mp3');if(this.toast!==toast||epoch!==s.epoch||!s.enabled||s.context.state!=='running')return;
   const source=s.context.createBufferSource(),gain=s.context.createGain();source.buffer=buffer;gain.gain.value=s.volume*s.level('achievement');source.connect(gain).connect(s.output());const node={source,gain,name:'achievement',base:1};s.nodes.add(node);source.onended=()=>{s.nodes.delete(node);source.disconnect();gain.disconnect()};source.start();this.soundNode=node;
  }catch{/* Browser/audio decode failures are not reported as successful playback. */}
 }
 nextToast(){
  if(this.toast||!this.queue.length||!this.member()||!this.playing||!this.account.gate?.hidden)return;
  const id=this.queue.shift(),a=ACHIEVEMENTS.find(a=>a.id===id);if(!a)return this.nextToast();this.toastId=id;
  const toast=this.toast=button('',()=>{this.dismissToast();this.open(id);this.nextToast()});toast.className='achievementToast';toast.setAttribute('popover','manual');toast.style.setProperty('--rarity',RARITIES[a.rarity]);toast.setAttribute('aria-label','Achievement Unlocked! '+a.name+'. Open achievements');toast.setAttribute('aria-live','polite');
  const text=el('span');text.append(el('strong','','Achievement Unlocked!'),el('span','',a.name));toast.append(achievementIcon(a),text);document.body.append(toast);this.layerToast();requestAnimationFrame(()=>requestAnimationFrame(()=>toast.classList.add('achievementToastIn')));this.playSound();
  this.toastTimer=setTimeout(()=>{toast.classList.remove('achievementToastIn');this.toastTimer=setTimeout(()=>{this.dismissToast();this.nextToast()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:250)},5000);
  const tick=()=>{if(this.toast!==toast)return;this.positionToast();this.toastFrame=requestAnimationFrame(tick)};tick();
 }
 layerToast(){
  const toast=this.toast;if(!toast)return;const dialogs=[...document.querySelectorAll('dialog[open]')],parent=this.topModal?.open?this.topModal:dialogs.filter(d=>{try{return d.matches(':modal')}catch{return true}}).at(-1)||document.body;
  if(toast.parentElement!==parent){if(toast.matches(':popover-open'))toast.hidePopover();parent.append(toast)}
  // Re-add to the top layer after a modal opens, including the minimap/map.
  if(toast.matches(':popover-open'))toast.hidePopover();toast.showPopover();this.positionToast();
 }
 positionToast(){const toast=this.toast;if(!toast)return;const frame=this.anchor?.getBoundingClientRect(),viewport=window.visualViewport;const top=viewport?.offsetTop||0,height=viewport?.height||innerHeight;toast.style.setProperty('--achievement-top',Math.min(top+height-toast.offsetHeight-8,Math.max(top+8,(frame?.bottom||top)+8))+'px')}
 dismissToast(){clearTimeout(this.toastTimer);cancelAnimationFrame(this.toastFrame);if(this.soundNode){try{this.soundNode.source.stop()}catch{}this.soundNode=null}this.toast?.remove();this.toast=null;this.toastId=null}
}

