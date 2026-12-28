import {installSelectionMenus} from '../public/selection-menu.js'
import {bodies,earth} from '../public/catalog.js'
import {Flight,V} from '../public/flight.js'
import {SurfaceSession} from '../public/surface.js'
import {Crew} from '../public/crew.js'
import {Economy,TRADER} from '../public/economy.js'
import {chambers} from '../public/lift-paths.js'
import {Scene,PerspectiveCamera} from '../public/vendor/three.module.js'
import {installTraining,guestState,nextStage} from '../public/first-flight.js'
import {installLocalization} from '../public/localization.js'
import {route,instruction,messages} from '../public/first-flight-ui.js'
const $=s=>document.querySelector(s)
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
const key='tzg-first-flight-1:guest'
const read=()=>JSON.parse(localStorage.getItem(key))?.step
const moon=bodies.find(b=>b.id==='Moon')
export async function run(touch=false,member=false){
 localStorage.removeItem(key)
 window.tzgNewGuest=false
 assert(!guestState(),'legacy guest enrolled')
 localStorage.setItem(key,JSON.stringify({step:19,save:{fp:999}}))
 assert(guestState().step===24&&guestState().save.fp===999,'legacy purchase migration')
 localStorage.removeItem(key)
 const loc=installLocalization(document,{storage:localStorage,observe:false})
 const defaultLang=touch?'my':'en'
 loc.setLanguage(defaultLang)
 const flight=new Flight(bodies),surface=new SurfaceSession(flight),crew=new Crew(surface),economy=new Economy(bodies,{}),camera=new PerspectiveCamera()
 const e=economy,home={active:true},lift={depth:0,origin:()=>lift.depth?chambers(surface.body)[0]:{x:-42,z:14}}
 surface.enter(earth,true)
 let selected,target=earth,owned=member&&touch,pending=null,server={},grants=0
 const account={guest:!member,loadedId:member?'fresh':null,applyReward(fp,rc){e.fp+=fp;e.rc+=rc;grants++},
 async rpc(name,args){if(name==='tzg_training_state_v2')return server
 if(name==='tzg_training_skip'){
  assert((server.skipAfter===5?server.step>=5:server.step>=28)&&server.step<63,'ineligible skip')
  server={step:64,skipped:true}
  return server
 }
 assert(server.step===args.p_step,'wrong server step');
 if([8,42].includes(server.step)){
  const body=server.step===8?'Earth':'Moon'
  server.baseline=Object.fromEntries([...e.inventory.values()].filter(r=>r.body===body).map(r=>[r.type,r.qty]))
  server.cargo=null
 }
 if([9,43].includes(server.step)){
  const body=server.step===9?'Earth':'Moon'
  server.cargo=[...e.inventory.values()].find(r=>r.body===body&&r.qty>(server.baseline[r.type]||0))?.type
 }
 server.step=nextStage(server.step);return server},
 cloud:{flush:async()=>{},async serverMutation(name,{p_step},apply){
 assert(p_step===server.step,'wrong mutation')
 const before={fp:e.fp,rc:e.rc,inventory:[]}
 apply(p_step===14?{fp:300,rc:before.rc,inventory:[{type:'quartz',body:'Earth',qty:1}]}:{fp:e.fp+500,rc:e.rc+50,inventory:[]},before)
 server.step++;return server
 }}}
 const api={scene:new Scene(),crew,surface,flight,economy,lift,camera,bodies,touch,trader:TRADER,distance:String,account:()=>account,
 building:{dialog:$('#craftingDialog'),near:()=>crew.pos.distanceTo(V(-28,0,-38))<12,label:$('#craft')},tradeLabel:()=>$('#trade'),
 started:()=>!home.active,home:()=>home,selected:()=>selected,target:()=>target,pending:()=>pending,owned:()=>owned,unlock:()=>owned=true,
 blocked:()=>false,language:()=>loc.language,notify:console.warn,pose:()=>({}),restore(){},cargo:id=>[...e.inventory.values()].some(r=>r.body===id&&!e.definition(r.type).kind)}
 const t=installTraining(api)

 // Exercise the production handler bodies, isolated from renderer, network and audio.
 const training=t,noop=()=>{},isBlocked=()=>false,experimental=null,requireSystemUnlock=()=>false
 const sfx={play:noop},prospecting={sync:noop,update:noop},inventoryUI={render:noop},tradeUI={render:noop}
 const clearInputs=noop,updateSurfaceControls=noop,updateSurfaceHUD=noop,resetWarpCamera=noop,toast=noop
 const open=id=>document.getElementById(id).showModal(),closeDialog=d=>d.close()
 let approvedWarp=null,pendingWarp=null,routeActive=false
 const bindings=(($)=>{
 function tradeMinerals(keys){if(!Array.isArray(keys)){openTrade();return}if(training&&!training.canSell(keys))return;const result=training?training.sell(keys):economy.sell(keys,surface,crew);if(!result.ok){sfx.play('error');toast(result.message);$('tradeStatus').textContent=result.message;return}training?.event('sell');sfx.play('sell');toast('Sold '+result.count+' items · +'+result.fp+' FP +'+result.rc+' RC'+(result.respawn?' · all minerals and trees respawned':''));$('tradeStatus').textContent=result.respawn?'Cargo sold · every world’s minerals and trees have respawned':'Selected cargo sold';prospecting.key='';prospecting.sync();inventoryUI.render(true);tradeUI.render()}
 function mineMineral(id){if(training&&!training.mine())return;if(economy.toolKind==='shovel'){digSnow(camera);return}if(economy.toolKind==='saw'){cutTree();return}if(isBlocked()||!crew.onFoot)return;if(economy.toolKind!=='pickaxe'||economy.cooldown>0||!surface.body?.solid)return;
 if(id===undefined)id=prospecting.pick(camera);const result=economy.hit(id,surface.body,crew.eye(),crew.onFoot);if(result.swing||result.ok)sfx.play('swing');if(!result.ok){return}sfx.play(result.collected?'break':'hit');if(result.collected){training?.event('mine',surface.body.id);sfx.play('pickup');toast('+1 '+result.node.name+' · '+result.node.fp+' FP sale value')}inventoryUI.render();prospecting.update(camera,performance.now()/1000)}
 function launchSurface(){if(training&&!training.launch())return;if(surface.requestLaunch()){clearInputs();updateSurfaceControls();updateSurfaceHUD();toast('Launch sequence started · T minus 5 seconds')}else toast('Launch is available while resting on the surface')}
 function confirmWarp(body,action){if(requireSystemUnlock(body.system)){flight.confirmationPending=false;return false}const denial=flight.warpDenial(body);if(denial){flight.confirmationPending=false;toast(denial);return false}const guardedAction=()=>{if(requireSystemUnlock(body.system)){flight.confirmationPending=false;return}const denial=flight.warpDenial(body);if(denial){flight.confirmationPending=false;toast(denial);return}action()};const cost=training?.funded(body)?{fp:0,rc:0}:economy.quote(body,flight.system,flight.pos);pendingWarp={body,action:guardedAction};$('warpDestination').textContent=body.name;$('warpPrice').textContent=cost.fp===0&&cost.rc===0?'0 FP / 0 RC':cost.fp+' FP'+(cost.rc?' + '+cost.rc+' RC':'');$('warpFunds').textContent=economy.fp+' FP · '+economy.rc+' RC';$('warpConfirm').disabled=economy.fp<cost.fp||economy.rc<cost.rc;open('warpConfirmDialog')}
 $('warpConfirm').onclick=()=>{const request=pendingWarp;if(!request)return;pendingWarp=null;closeDialog($('warpConfirmDialog'));flight.confirmationPending=false;request.action()};
 flight.beforeNavigate=(body,mode,willWarp)=>{if(training?.active()&&(mode!=='warp'||!willWarp||!training.canWarp(body)))return false;if(experimental?.isolated)return false;flight.confirmationPending=false;if(requireSystemUnlock(body.system)){routeActive=false;return false}if(!willWarp)return true;if(approvedWarp!==body){flight.confirmationPending=true;confirmWarp(body,()=>{approvedWarp=body;const accepted=flight.navigate(body,mode);approvedWarp=null;if(accepted)toast('Warp charging · '+body.name);else toast(flight.lastDenial||'Warp unavailable')});return false}approvedWarp=null;const paid=training?.funded(body)?{ok:true}:economy.payWarp(body,flight.system,flight.pos);if(!paid.ok){flight.lastDenial=paid.message;return false}training?.event('warp',body);resetWarpCamera();sfx.play('warp');return true};
 return {tradeMinerals,mineMineral,launchSurface}
 })(id=>document.getElementById(id))
 api.pending=()=>pendingWarp?.body
 await t.connect();assert(!t.active(),'missing training record active')

 const balances=[e.fp,e.rc,grants]
 server={step:4,skipAfter:5,canSkip:false}
 if(!member)localStorage.setItem(key,JSON.stringify({step:4,routeVersion:2}))
 await t.connect();t.tick(true)
 assert(!$('#firstFlight .flightSkip'),'skip before five')
 server={step:5,skipAfter:5,canSkip:true}
 if(!member)localStorage.setItem(key,JSON.stringify({step:5,routeVersion:2}))
 await t.connect();t.tick(true)
 const btn=$('#firstFlight .flightSkip')
 assert(btn&&btn.textContent===(touch?'ကျော်ရန်':'Skip'),'skip locale')
 btn.click()
 assert($('#firstFlightSkip')?.open&&$('#flightSkipWarning').textContent,'missing skip menu')
 const dialog=$('#firstFlightSkip'),actions=dialog.querySelector('.flightSkipActions')
 assert(dialog.clientHeight<=actions.offsetTop+actions.offsetHeight+2,'skip dialog stretched below actions')
 $('#firstFlightSkip [data-keep]').click()
 assert(t.active()&&!$('#firstFlightSkip'),'cancel skipped training')
 t.tick(true);btn.click();$('#firstFlightSkip [data-dismiss]').click()
 t.tick(true);btn.click()
 await $('#firstFlightSkip [data-confirm]').onclick()
 assert(!$('#firstFlightSkip'),'dialog leaked')
 assert(!t.active()&&!$('#firstFlight')&&!$('#firstFlightDone'),'skip cleanup')
 assert((member?server:JSON.parse(localStorage.getItem(key))).skipped,'missing skip flag')
 await t.connect()
 assert(!t.active()&&JSON.stringify(balances)===JSON.stringify([e.fp,e.rc,grants]),'skip repeated or paid out')

 localStorage.removeItem(key)
 if(member)e.add('quartz',7);window.tzgNewGuest=true;server={step:0,skipAfter:member&&!touch?5:22,canSkip:false};await t.connect()
 const step=()=>member?server.step:read()
 const tick=async()=>{t.tick(true);for(let n=0;n<15;n++)await Promise.resolve()}
 const search=$('#search'),map=$('#mapDialog'),shop=$('#tradeDialog'),panel=$('#liftPanel'),craft=$('#craftingDialog'),confirm=$('#warpConfirmDialog')
 const pos=crew.pos
 $('.homePlayChoices').hidden=true;search.value=''
 const stages=[...Array(64).keys()]
 stages.splice(57,0,...stages.splice(18,6))
 const choices=installSelectionMenus(document)
 $('#systemFilter').onchange=e=>{selected=bodies.find(x=>x.system===e.target.value)}
 $('#systemFilter').value='Sol'
 for(const i of stages){
  const k=route[i],b=i<46?moon:earth
  assert(step()===i,'expected '+i+' before '+k+', got '+step())
  await tick()
  const completed=stages.indexOf(i)
  const threshold=member&&!touch?5:22
  if(step()===i&&i!==63)assert(!!$('#firstFlight .flightSkip')===(completed>=threshold),'skip eligibility at '+i)
  if(i===28)assert($('#firstFlight .flightSkip'),'no skip on first space step')
  if(i===0||i===63){
   for(const lang of ['fr','ja','th','my','en',defaultLang]){
    loc.setLanguage(lang)
    loc.setChatLanguage(lang==='my'?'en':'my')
    await tick();await tick()
    const text=i===0?$('#firstFlight aside div').textContent:$('#firstFlightDone h2').textContent
    assert(text===(i===0?instruction(0,lang,touch):messages(lang)[1]),'language '+lang+' '+text)
    assert(step()===i,'language changed progress')
    for(let n=0;n<64;n++)assert(instruction(n,lang,touch)?.length,'missing instructions')
   }
  }
  if(i===0)assert(!t.launch()&&!t.canSell([]),'premature actions')
  if(i===9||i===43){assert(t.mine(),'mine disabled');assert(step()===i,'mine advanced early')}
  if(i===37){
   surface.enter(earth,true)
   await tick();assert(step()===37&&t.launch(),'respawn recovery')
   surface.body=null;map.show();search.value=''
   await tick();assert($('#firstFlight aside div').textContent===instruction(i,defaultLang,touch,'search'),'recovery map')
   map.close();surface.enter(moon,true)
  }
  if(i===33||i===55){
   confirm.close();pendingWarp=null;await tick()
   assert(step()===i,'cancelled warp advanced')
   assert(!flight.navigate(b,'warp')&&confirm.open,'warp did not reopen')
  }
  if(i===34||i===56){t.event('arrive',b===moon?earth:moon);assert(step()===i,'wrong body accepted')}
  if(i===14||i===62)assert(!t.canSell(['bad']),'unrelated sale')
  if(step()===i)switch(k){
   case 'play':$('.homePlayChoices').hidden=false;break
   case 'solo':home.active=false;break
   case 'leave':assert(crew.leave(),'leave');break
   case 'lift':pos.set(-42,0,14);break
   case 'panel':panel.showModal();break
   case 'down':{panel.close();lift.depth=50;const r=lift.origin();crew.inCave=true;pos.set(r.x,-50,r.z);break}
   case 'equip':e.equip('pickaxe');break
   case 'ore':{const r=lift.origin();pos.set(r.x,-50,r.z+6.6);break}
   case 'mine':{
    const n=e.nodes(surface.body).find(m=>m.level===50&&m.hp&&crew.eye().distanceTo(m.pos)<6)
    assert(n,'no reachable ore')
    for(let j=0;j<30&&!e.depleted.has(n.id);j++){e.cooldown=0;bindings.mineMineral(n.id);if(!e.depleted.has(n.id)){await tick();assert(step()===i,'partial hit counted')}}
    assert(e.depleted.has(n.id),'collection');break}
   case 'back':{const r=lift.origin();pos.set(r.x,-50,r.z);break}
   case 'up':lift.depth=0;crew.inCave=false;pos.set(-42,0,14);break
   case 'trade':pos.set(0,0,-39);break
   case 'shop':shop.showModal();break
   case 'sell':case 'lunar':{const keys=[...e.inventory.keys()].filter(key=>!e.definition(e.inventory.get(key).type).kind)
    assert(t.canSell(keys),'sale guard');bindings.tradeMinerals(keys);if(member)assert(e.count('quartz')>=6,'lost prior inventory '+i+' '+e.count('quartz'));shop.close();break}
   case 'workshop':pos.set(-28,0,-32);break
   case 'recipes':craft.showModal();break
   case 'craft':assert(!t.canCraft('concrete-gray',true)&&t.canCraft('concrete-gray',false)&&e.craft('concrete-gray'),'craft');t.event('craft','concrete-gray');craft.close();break
   case 'map':case 'atlas':
    map.show();map.setAttribute('aria-busy','true');await tick()
    assert(step()===i&&$('#firstFlight').hidden,'pointer shown during map load')
    map.removeAttribute('aria-busy');break
   case 'select':selected=b;t.event('select',selected);break
   case 'systems':case 'order':
    $('#systemFilter + .gameSelectTrigger').click()
    assert($('.mapSelectionDialog[open]'),'system selector not open');break
   case 'firstSystem':case 'nextSystem':{
    const id=i===20?'Proxima':'TRAPPIST-1'
    assert(!t.unlock(id),'purchase enabled')
    const dialog=$('.mapSelectionDialog[open]')
    dialog.querySelector('[data-value="'+id+'"]').click()
    for(const a of dialog.getAnimations())a.finish()
    await new Promise(r=>setTimeout(r,510))
    assert(!dialog.open&&selected.system===id,'selection state '+dialog.open+' '+selected.system);break}
   case 'close':map.close();break
   case 'ship':pos.copy(surface.pos);break
   case 'board':assert(t.board()&&crew.board(),'board');break
   case 'launch':bindings.launchSurface();assert(surface.phase==='countdown','launch');await tick();assert(step()===i,'early ignition');for(let j=0;j<301;j++)surface.step(1/60,flight.input);break
   case 'fly':for(let j=0;j<16000&&surface.active;j++)surface.step(1/60,{...flight.input,z:1});assert(!surface.active,'exit atmosphere');break
   case 'search':search.value=b.id;break
   case 'target':target=selected;map.close();break
   case 'warp':
    flight.pos.copy(target===moon?earth.pos:moon.pos).add(V(0,6000,0))
    assert(!flight.navigate(b,'warp')&&confirm.open&&pendingWarp.body===b,'open confirmation')
    break
   case 'confirm':{
    $('#warpConfirm').click()
    assert(flight.nav?.kind==='warp','warp '+flight.lastDenial);break}
   case 'arrive':for(let j=0;j<4000&&flight.nav;j++)flight.step(1/60);assert(flight.event?.type==='arrive','arrival');t.event('arrive',flight.event.b);break
   case 'enter':surface.enter(b);break
   case 'land':surface.pos.y=surface.floor+80;assert(surface.requestLand(),'land');for(let j=0;j<4000&&surface.phase!=='parked';j++)surface.step(1/60,flight.input);break
   case 'claim':{const before=e.fp;await $('#firstFlightDone button').onclick({currentTarget:$('#firstFlightDone button')})
    assert(e.fp===before+500&&api.scene.children.length===0,'reward or marker cleanup');await t.connect();assert(!t.active()&&e.fp===before+500,'duplicate claim');break}
  }
  if(step()===i)await tick()
  for(let n=0;n<15;n++)await Promise.resolve()
  assert(step()===nextStage(i),'stuck at '+i+' '+k+' got '+step()+' '+$('#firstFlight aside')?.textContent)
  if([11,17,18,20,44,50,62].includes(i)){await t.connect();assert(step()===nextStage(i),'resume')}
  assert(instruction(i,touch,touch),'copy')
 }
 assert(owned===(member&&touch),'system ownership changed')
 choices.dispose();t.reset();loc.dispose()
 return (member?'member':'guest')+' '+(touch?'mobile MY':'desktop EN')+' 64/64'
}
