import {rank,route,Instructor,reward,instruction} from './first-flight-ui.js'
import {ConeGeometry,Mesh,MeshBasicMaterial} from './vendor/three.module.js'
import {X,Z,aboard} from './lift-motion.js'
import {chambers} from './lift-paths.js'
const $=s=>document.querySelector(s)
const guestKey='tzg-first-flight-1:guest'
// Retain persistent IDs while moving the former purchase stages to the final lesson.
export const nextStage=i=>i===17?24:i===62?18:i===23?63:i+1
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
export function guestState(){
 const old=read(guestKey)
 if(old){
  if(old.routeVersion!==2){
   if(old.step>=18&&old.step<=23)old.step=24
   old.routeVersion=2
   localStorage.setItem(guestKey,JSON.stringify(old))
  }
  if(old.canSkip===undefined){
   old.canSkip=old.step>0&&old.step<63
   localStorage.setItem(guestKey,JSON.stringify(old))
  }
  return old
 }
 if(!window.tzgNewGuest)return null
 const initial={step:0,canSkip:false,routeVersion:2}
 localStorage.setItem(guestKey,JSON.stringify(initial))
 return initial
}
export function installTraining(g){
 const {crew,surface,flight,economy:e,lift,building,camera,bodies}=g
 let marker,session,epoch=0,view,ore,warp,chosen,waiting=false
 const who=()=>g.account()?.guest?'guest':g.account()?.loadedId
 const maySkip=s=>!!s&&s.step<63&&rank(s.step)>=s.skipAfter&&rank(s.stored)>=s.skipAfter
 const current=()=>session&&who()===session.id&&session.step<64
 const active=()=>!!current()||waiting
 // Track movement at render speed. Re-evaluate the route on input or state changes.
 let hint=null,refreshAt=0
 const invalidate=ev=>{if(!ev||ev.target!==view?.root)hint=null}
 function reset(){
  invalidate()
  if(marker){marker.removeFromParent();marker.geometry.dispose();marker.material.dispose();marker=null}
  epoch++;view?.destroy();view=null;session=null;waiting=false;ore=warp=chosen=null
 }
 async function connect(){
  reset()
  const ticket=epoch,id=who()
  if(!id)return
  waiting=true
  try{
   const state=id==='guest'?guestState():await g.account().rpc('tzg_training_state_v2')
   if(ticket!==epoch||id!==who())return
   waiting=false
   if(!state||!Number.isInteger(state.step)||state.step>=64)return
   // Keep the milestone across transitions, even when connecting at Play.
   const skipAfter=id==='guest'?(state.canSkip?5:rank(28)):(state.skipAfter===5?5:rank(28))
   session={id,skipAfter,baseline:state.baseline||{},cargo:state.cargo,step:state.step,stored:state.step,reward:state.reward||reward,key:'tzg-first-flight-1:'+id}
   view=new Instructor(skip)
   if(id==='guest'&&state.proxima)g.unlock()
   const cached=read(session.key)
   if(cached?.step===state.step&&cached.pose)g.restore(cached.pose)
   else if(state.step<=27)g.startEarth?.()
   if([7,41].includes(session.step))unequip()
   if(id!=='guest'&&session.cargo&&[14,62].includes(state.step)&&!newOre(state.step===14?'Earth':'Moon'))advance(state.step)

  }catch(err){
   if(ticket!==epoch)return
   if(err.code==='PGRST202'){waiting=false;return}
   g.notify(instruction(0,document.documentElement.lang,g.touch,'sync'))
   setTimeout(()=>{if(ticket===epoch)connect()},3500)
  }
 }
 function unequip(){if(e.equipped==='pickaxe')e.equip('pickaxe')}
 function saveGuest(){
  if(!g.account()?.guest||session)return
  try{
   const saved=read(guestKey)
   if(saved?.step===64){
    saved.save={fp:e.fp,rc:e.rc,inventory:[...e.inventory.values()]}
    localStorage.setItem(guestKey,JSON.stringify(saved))
   }
  }catch{}
 }
 function persist(s=session){
  if(!s||s.id!==who())return
  const data={routeVersion:2,canSkip:s.skipAfter===5,baseline:s.baseline,cargo:s.cargo,step:s.step,pose:s.step<64?g.pose():null}
  if(s.id==='guest'&&rank(read(guestKey)?.step)>rank(s.step)){reset();return}
  if(s.id==='guest')Object.assign(data,{save:e.serialize(),proxima:g.owned()})
  try{localStorage.setItem(s.key,JSON.stringify(data))}
  catch{if(s.id==='guest')g.notify(instruction(s.step,g.language(),g.touch,'sync'))}
 }
 function mutate(s,step){
  const a=g.account()
  return a.cloud.serverMutation('tzg_training_advance',{p_step:step},(state,before)=>{
   if(s!==session||s.id!==who())return
   const qty=rows=>rows.find(r=>r.type==='quartz'&&r.body==='Earth')?.qty||0
   const n=qty(state.inventory)-qty(before.inventory)
   if(n>0)e.add('quartz',n)
   a.applyReward(state.fp-before.fp,state.rc-before.rc)
  })
 }
 async function sync(s){
  if(s.busy||s.id==='guest')return
  s.busy=true
  try{
   while(s===session&&who()===s.id&&rank(s.stored)<rank(s.step)){
    const k=s.stored
    if([8,9,14,17,42,43,62].includes(k)&&!g.account().cloud.externalPending)await g.account().cloud.flush()
    if(s!==session)return
    const result=k===14?await mutate(s,k):await g.account().rpc('tzg_training_step',{p_step:k})
    if(result.step===64){if(session===s)reset();return}
    if(result.step!==nextStage(k))throw Error('Reload to sync training')
    s.stored=result.step;s.failed=false;invalidate()
   }
  }catch(error){
   if(session===s){s.failed=true;invalidate();setTimeout(()=>{if(s===session)sync(s)},3000)}
  }finally{s.busy=false}
 }
 function advance(k){
  if(!current()||session.skipping||session.step!==k)return
  const s=session
  if(k===8||k===42){
   s.baseline=Object.fromEntries([...e.inventory.values()].filter(r=>r.body===(k===8?'Earth':'Moon')).map(r=>[r.type,r.qty]))
   s.cargo=null
  }
  if(k===9||k===43)s.cargo=newOre(k===9?'Earth':'Moon')?.type
  if(k===14&&s.id==='guest'){
   e.add('quartz',1);e.fp=Math.max(e.fp,300);e.changed()
  }
  invalidate();s.step=nextStage(k)
  if([7,41].includes(s.step))unequip()
  if(s.id==='guest')s.stored=s.step
  persist();sync(s)
 }
 async function skip(){
  if(!current()||!maySkip(session)||session.skipping)throw Error('Skip unavailable')
  const s=session
  s.skipping=true
  try{
   if(s.id==='guest'){
    const commit=()=>{
     if(session!==s||who()!==s.id)return
     const saved=read(guestKey)
     if(saved?.step===64)return
     if(!saved||rank(saved.step)<s.skipAfter||saved.step>=63)throw Error('Skip unavailable')
     localStorage.setItem(guestKey,JSON.stringify({step:64,routeVersion:2,skipped:true,canSkip:false,save:e.serialize(),proxima:g.owned()}))
    }
    if(navigator.locks)await navigator.locks.request(guestKey,commit);else commit()
   }else{
    const a=g.account()
    if(a.cloud.externalPending?.name==='tzg_training_advance'||a.cloud.externalRunning)throw Error('Save pending')
    const result=await a.rpc('tzg_training_skip')
    if(!result?.skipped||result.step!==64)throw Error('Skip not saved')
   }
   if(s===session)reset()
  }finally{s.skipping=false}
 }
 async function claim(){
  if(!current()||session.skipping||session.step!==63||session.stored!==63)return
  const s=session
  if(s.id==='guest'){
   const grant=()=>{
    if(read(guestKey)?.step!==63){reset();return}
    const save=e.serialize()
    save.fp+=reward.fp;save.rc+=reward.rc
    localStorage.setItem(guestKey,JSON.stringify({step:64,routeVersion:2,save,proxima:g.owned()}))
    g.account().applyReward(reward.fp,reward.rc)
   }
   if(navigator.locks)await navigator.locks.request(guestKey,grant);else grant()
  }else await mutate(s,63)
  if(s===session)reset()
 }
 function event(type,b){
  invalidate()
  if(!current())return
  const i=session.step
  if(type==='select')chosen=b
  if(type==='warp'){warp=b;if(i===32||i===54)advance(i);if([33,55].includes(session.step))advance(session.step)}
  if(type==='arrive'&&warp===b){
   if((i===34&&b.id==='Moon')||(i===56&&b.id==='Earth'))advance(i)
   warp=null
  }
  if(type==='craft'&&i===17&&b==='concrete-gray')advance(i)
  if(type==='sell'&&(i===14||i===62))advance(i)
  if(type==='mine'&&((i===9&&b==='Earth')||(i===43&&b==='Moon')))advance(i)

 }
 function newOre(body){
  return [...e.inventory.values()].find(r=>r.body===body&&!e.definition(r.type).kind&&(!session.cargo||r.type===session.cargo)&&r.qty>(session.baseline[r.type]||0))
 }
 function sell(keys){
  if(!current())return e.sell(keys,surface,crew)
  const row=newOre(session.step===14?'Earth':'Moon')
  if(!row||!keys.includes(row.key)||!e.canSell(surface,crew))return {ok:false,message:'Select tutorial ore'}
  const keep=session.baseline[row.type]||0
  if(!keep)return e.sell([row.key],surface,crew)
  // Split the stack only for the synchronous sale. Economy removes the sold stack before notifying observers.
  const key='training|'+row.key,qty=row.qty
  e.inventory.set(key,{...row,key,qty:qty-keep})
  row.qty=keep
  try{return e.sell([key],surface,crew)}
  finally{if(e.inventory.delete(key))row.qty=qty}
 }
 function canSell(keys){
  if(!current())return true
  const {step:i,stored}=session
  return (i===14||i===62)&&stored===i&&keys.includes(newOre(i===14?'Earth':'Moon')?.key)
 }
 function canCraft(id,buy){return !current()||session.step===17&&!buy&&id==='concrete-gray'&&session.stored===17}
 function canWarp(b){
  if(!current())return true
  const i=session.step
  return b?.id===destination()&&[32,33,34,35,36,54,55,56,57,58].includes(i)||b?.id==='Moon'&&i>=37&&i<=49||b?.id==='Earth'&&(i<=27||i>=59)
 }
 function destination(){return session.step<46?'Moon':'Earth'}
 function track(now){
  const {point,world,body,button}=hint
  let distance
  if(world){
   const d=crew.pos.distanceTo(point)
   if(marker){
    marker.visible=true;marker.position.copy(point);marker.position.y+=1.45+.12*Math.sin(now*.004)
    marker.scale.setScalar(Math.min(3,Math.max(.55,d/21)))
   }
   const meters=Math.round(d)
   if(hint.meters!==meters){hint.meters=meters;hint.label=meters+' m'}
   distance=hint.label
  }else if(body){
   point.copy(body.pos).sub(flight.pos)
   distance=g.distance(Math.max(0,point.length()-body.r))
  }
  view.place(button,point,camera,distance)
 }
 function tick(force=false){
  if(!current()||session.skipping)return
  if(view.skipDialog?.open){
   if(marker)marker.visible=false
   invalidate()
   if(session.step===63)view.closeSkip()
   return
  }
  const now=performance.now()
  if(g.blocked()||document.hidden){
   invalidate();if(marker)marker.visible=false
   if(!view.root.hidden||view.dialog)view.hide()
   return
  }
  if(!force&&hint&&now<refreshAt&&(!hint.button||hint.button.isConnected)&&
    hint.foot===crew.onFoot&&hint.phase===surface.phase&&hint.nav===flight.nav&&hint.cave===crew.inCave){
   return track(now)
  }
  invalidate()
  if(marker)marker.visible=false
  const {step:i,stored}=session,k=route[i],language=g.language(),touch=g.touch
  const home=g.home(),foot=crew.onFoot,body=surface.active?surface.body:null,moon=i>=37&&i<=49
  const target=destination(),dest=bodies.find(b=>b.id===target)
  const cue=(key,el,point,world=false,body=null)=>{
   const button=typeof el==='string'?$(el):el
   hint={button,point,world,body,foot,phase:surface.phase,nav:flight.nav,cave:crew.inCave}
   refreshAt=now+100
   view.show(i,key,language,touch,button,maySkip(session))
   if(hint)track(now)
  }
  const world=(key,p)=>{
   if(g.scene){
    if(!marker){
     marker=new Mesh(new ConeGeometry(.33,.55,6),new MeshBasicMaterial({color:0xffde62,toneMapped:false,transparent:true,opacity:.95,depthWrite:false}))
     marker.rotation.z=Math.PI;g.scene.add(marker)
    }
   }
   return cue(key,null,p,true)
  }
  const done=()=>advance(i)
  const map=$('#mapDialog')?.open,search=$('#search')?.value.trim().toLowerCase()
  if(map&&(g.mapLoading?.()||$('#mapDialog[aria-busy="true"],#mapDialog [role="progressbar"]:not([hidden]),#mapDialog [data-loading="true"]'))){view.hide();return}
  const confirm=$('#warpConfirmDialog')?.open
  const shop=$('#tradeDialog')?.open,craft=building.dialog.open,panel=$('#liftPanel')?.open
  if($('#settingsDialog[open],#terrainWelcome[open],#dailyRewards[open],#achievementsMenu[open]'))return view.hide()
  if(home?.active){
   if(home.busy||home.leaving){view.hide();return}
   if(!$('.homePlayChoices')?.hidden&&$('.homeSingleplayer')){
    if(i===0)return done()
    return cue('solo','.homeSingleplayer')
   }
   return cue('play','.homePlay')
  }
  if(!g.started())return view.hide()
  if(i<2)return done()
  if(i===2)return body?.id==='Earth'&&surface.phase==='parked'?done():cue('load')
  if(session.failed||[8,9,14,17,42,43,62].some(n=>rank(stored)<=rank(n)&&rank(i)>rank(n))||([14,17,62,63].includes(i)&&rank(stored)<rank(i)))return cue('sync')
  if(i===63){
   if(shop)$('#tradeDialog').close()
   return view.complete(language,session.reward,claim)
  }
  if(shop&&![13,14,61,62].includes(i))return cue('dismiss','#tradeDialog [data-close]')
  if(craft&&![16,17].includes(i))return cue('dismiss','#craftingDialog .dialogHead button')
  if(body&&map&&!(i>=18&&i<=23||i>=28&&i<=31||i>=50&&i<=53))return cue('dismiss','#mapDialog [data-close]')
  if(i>=18&&i<=23){
   if(i===23)return map?cue('close','#mapDialog [data-close]'):done()
   if(!map)return cue('map','#mapBtn')
   if(i===18)return done()
   const menu=$('.mapSelectionDialog[open]:has([data-value="Proxima"])')
   const filter=$('#systemFilter'),trigger=$('#systemFilter + .gameSelectTrigger')||filter
   if(menu?.inert)return view.hide()
   if(i===19||i===21)return menu?done():cue(k,trigger)
   const name=i===20?'Proxima':'TRAPPIST-1'
   if(!menu&&filter?.value===name&&g.selected()?.system===name)return done()
   if(!menu)return cue(i===20?'systems':'order',trigger)
   return cue(k,menu.querySelector('[data-value="'+name+'"]'))
  }
  const walking=i<=17||i>=37&&i<=45||i>=59
  const walkBody=moon?'Moon':'Earth'
  if(walking&&(!body||body.id!==walkBody||surface.phase!=='parked')){
   if(body?.id===walkBody)return cue('land','#surfaceLandBtn')
   return recover(walkBody)
  }
  if(walking&&!foot)return cue('leave','#exitShipBtn')
  if(k==='leave')return done()
  const walkShip=()=>crew.canBoard?cue('board','#exitShipBtn'):world('ship',surface.pos)
  function recover(name){
   if(body)return foot?walkShip():surface.phase==='parked'?cue('launch','#surfaceLaunchBtn'):cue('fly','#forwardPad')
   const b=bodies.find(b=>b.id===name)
   if(flight.nav)return cue('arrive')
   if(confirm)return cue('confirm','#warpConfirm')
   if(g.target()!==b||map)return navigateMap(name)
   return flight.warpDenial(b).startsWith('Already')?approach(b):warpCue(b)
  }
  function approach(b){
   const p=b.pos.clone().sub(flight.pos)
   return cue('enter',null,p,false,b)
  }
  function warpCue(b){return flight.warpDenial(b)?cue('clear','#forwardPad'):cue('warp','#gaugeWarpBtn')}
  function navigateMap(name){
   if(!map)return cue('atlas','#mapBtn')
   if(search!==name.toLowerCase())return cue('search','#search')
   if(g.selected()?.id!==name||chosen?.id!==name)return cue('select',catalog(name))
   return cue('target','#selectTarget')
  }
  function catalog(name){return [...document.querySelectorAll('#catalog button')].find(btn=>btn.dataset.world===name)}
  if(i>=4&&i<=11||i>=38&&i<=45||foot&&crew.inCave){
   const base=i>=38&&i<=45?38:4,n=i-base
   const p=crew.pos,o=lift.origin(),inside=aboard(p.x-o.x+X,p.z-o.z+Z)&&Math.abs(p.y+lift.depth)<.35
   const atBottom=crew.inCave&&Math.abs(p.y+50)<5
   const goUp=n>=6||n<0
   if(lift.riding)return cue(goUp?'up':'down')
   if(goUp&&!crew.inCave&&(n===6||n===7))return done()
   if(n===6&&inside&&crew.inCave)return done()
   if(!goUp&&atBottom&&n<3)return done()
   if(!goUp&&atBottom){
    if(panel)return cue('dismiss','#liftPanel header button')
    if(e.toolKind!=='pickaxe')return cue('equip','#hotbar button:first-child')
    if(n===3)return done()
    if(!ore||ore.body!==body.id||e.depleted.has(ore.id)){
     const r=chambers(body)[0]
     ore=e.nodes(body).filter(x=>x.hp&&x.level===50&&!x.passage).sort((a,b)=>Math.hypot(a.pos.x-r.x,a.pos.z-r.z-6.6)-Math.hypot(b.pos.x-r.x,b.pos.z-r.z-6.6))[0]
    }
    if(!ore)return cue('back','#liftPrompt')
    const near=crew.eye().distanceTo(ore.pos)<=6
    if(n===4&&near)return done()
    if(n===5&&newOre(body.id))return done()
    return world(near?'mine':'ore',ore.pos)
   }
   if(inside&&!goUp&&n===0)return done()
   if(inside&&panel&&!goUp&&n===1)return done()
   if(panel)return cue(!inside?'call':goUp?'up':'down',!inside?'#liftPanel main button':'#liftPanel [data-depth="'+(goUp?0:50)+'"]')
   if(inside)return cue(goUp?'up':'panel','#liftPrompt')
   const call=Math.abs(lift.depth+p.y)>3
   if(call&&!$('#liftPrompt').hidden)return cue('call','#liftPrompt')
   const point=p.clone().set(o.x,p.y,o.z+(call||p.z<o.z+2&&Math.abs(p.x-o.x)>1.5?3:0))
   return world(goUp?'back':'lift',point)
  }
  if(['trade','shop','sell','lunar'].includes(k)){
   if(!e.canSell(surface,crew))return world('trade',g.trader.clone().setZ(g.trader.z+6))
   if(k==='trade')return done()
   if(!shop)return !g.tradeLabel()||g.tradeLabel().hidden?world('shop',g.trader.clone().setY(2.3).setZ(g.trader.z+4.9)):cue('shop',g.tradeLabel())
   if(k==='shop')return done()
   return cue(k,'#sellAll')
  }
  if(i>=15&&i<=17){
   if(!building.near())return world('workshop',crew.pos.clone().set(-28,1,-32))
   if(i===15)return done()
   if(!craft)return building.label.hidden?world('recipes',crew.pos.clone().set(-28,2,-33)):cue('recipes',building.label)
   if(i===16)return done()
   if(e.count('concrete-gray')>=5&&!e.count('quartz'))return done()
   const btn=$('[data-recipe="concrete-gray"] button')
   return cue('craft',btn||'#craftSearch')
  }
  if(['ship','board','launch','fly'].includes(k)){
   if(!body)return i<48&&moon?recover('Moon'):done()
   if(moon&&body.id!=='Moon'&&i<48)return recover('Moon')
   if(foot)return k==='ship'&&crew.canBoard?done():walkShip()
   if(k==='ship'||k==='board')return done()
   if(surface.phase==='parked'||surface.phase==='countdown')return cue('launch','#surfaceLaunchBtn')
   if(k==='launch'&&surface.phase==='flying')return done()
   return cue('fly',touch?'#forwardPad':null)
  }
  if(body){
   if(body!==dest||!['enter','land'].includes(k)){
    if(foot)return walkShip()
    if(surface.phase==='parked'||surface.phase==='countdown')return cue('launch','#surfaceLaunchBtn')
    return cue('fly',touch?'#forwardPad':null)
   }
   if(k==='enter')return done()
   if(k==='land'&&body.id==='Earth'&&surface.altitude>=800)return cue('descend',touch?'#forwardPad':null)
   if(k==='land')return surface.phase==='parked'&&surface.onGround?done():cue('land','#surfaceLandBtn')
   return cue('fly','#forwardPad')
  }
  if(['search','select'].includes(k)&&!map)return cue('atlas','#mapBtn')
  if(k==='atlas'&&map){chosen=null;return done()}
  if(k==='search'&&map&&search===target.toLowerCase()){chosen=null;return done()}
  if(k==='select'&&map&&chosen===dest&&g.selected()===dest)return done()
  if(k==='target'&&!map&&g.target()===dest)return done()
  if(['atlas','search','select','target'].includes(k)||map||g.target()!==dest)return navigateMap(target)
  if(k==='warp'&&confirm&&g.pending()===dest)return done()
  if(k==='confirm'&&flight.nav?.kind==='warp'&&flight.nav.b===dest){warp=dest;return done()}
  if(confirm)return cue('confirm','#warpConfirm')
  if(flight.nav?.kind==='warp')return cue('arrive')
  if(k==='enter'||k==='land')return flight.pos.distanceTo(dest.pos)>dest.r*12+300&&!flight.warpDenial(dest)?warpCue(dest):approach(dest)
  return warpCue(dest)
 }
 const guard=ev=>{
  if(!active())return
  const el=ev.target.closest?.('button')
  if(current()&&session.step>=18&&session.step<=23&&el?.matches('#selectTarget')||
    el?.matches('#resetBtn,#railBookmarks,#addBookmark,#cleanBtn,.homeMultiplayer,#addStop,#railHome,#railOrbit,#modeBtn,#orbitBtn,#jumpCancel,#craftingDialog .craftCard:not([data-recipe="concrete-gray"]) button')||
    waiting&&el?.matches('.homePlay,.homeSingleplayer')||
    current()&&el?.matches('#warpConfirm')&&!canWarp(g.pending())){
    ev.preventDefault();ev.stopImmediatePropagation()
  }
 }
 for(const type of ['click','input','change','keydown','keyup','resize','beforetoggle','close','visibilitychange']){
  window.addEventListener(type,invalidate,true)
 }
 window.addEventListener('click',guard,true)
 window.addEventListener('tzg-guest-start',connect)
 window.addEventListener('tzg-signed-in',connect)
 window.addEventListener('storage',ev=>{if(ev.key===guestKey&&session?.id==='guest'&&rank(read(guestKey)?.step)>rank(session.step))location.reload()})
 window.addEventListener('pagehide',()=>{if(current())persist()})
 return {connect,reset,tick,event,active,saveGuest,sell,canSell,canCraft,canWarp,
  mine:()=>!current()||session.stored===session.step&&[9,43].includes(session.step),
  board:()=>!current()||!crew.onFoot||[24,25,26,27,46,47,48,49].includes(session.step)||surface.body?.id!==(session.step>=37&&session.step<50?'Moon':'Earth'),
  launch:()=>!current()||[26,27,28,29,30,31,32,33,34,35,36,48,49,50,51,52,53,54,55,56,57,58].includes(session.step)||surface.body?.id!==(session.step>=37&&session.step<50?'Moon':'Earth')&&session.step>=28,
  unlock:()=>!current(),
  funded:b=>current()&&b?.id==='Moon'&&session.step>=28&&session.step<50&&e.fp<300}
}
