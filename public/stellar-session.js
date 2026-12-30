import {AUTH_TIMEOUT,SOCKET_TIMEOUT} from './network-reliability.js?v=331';
// Solo sockets are isolated by the Worker. Multiplayer uses the existing room socket.
class Solo {
 constructor(){this.failures=0;this.retry=0;this.generation=0}
 close(){
  this.failures=0;this.generation++;this.socket?.close();this.socket=this.room=null;this.live=false;this.pending=false;this.retry=0;
 }
 send(m){
  if(this.socket?.readyState!==1)return false;
  this.socket.send(JSON.stringify(m));return true;
 }
 get shipLoss(){return this.room?.players[0]?.loss}
 async connect(network,guest){
  if(this.pending||this.socket||performance.now()<this.retry)return;
  const generation=++this.generation;
  this.pending=true;
  try{
   let deadline,jwt;
   try{
    jwt=guest?'guest':await Promise.race([network?.token(),new Promise(resolve=>{deadline=setTimeout(()=>resolve(null),AUTH_TIMEOUT)})]);
   }finally{clearTimeout(deadline)}
   if(generation!==this.generation)return;
   if(!jwt){this.failures++;return}
   const url=new URL('/solo',network?.endpoint||'https://tzg-multiplayer-beta.appleeroblox.workers.dev');
   url.protocol=url.protocol==='https:'?'wss:':'ws:';
   const protocols=['tzg-beta',jwt];
   if(guest&&sessionStorage.tzgFlight)protocols.push(sessionStorage.tzgFlight);
   const ws=this.socket=new WebSocket(url,protocols);
   this.live=false;
   const failed=()=>{
    if(this.socket!==ws)return;
    clearTimeout(timeout);
    if(!this.live)this.failures++;
    this.live=false;this.socket=null;this.room=null;this.retry=performance.now()+Math.min(12000,2000*Math.max(1,this.failures));
   };
   const timeout=setTimeout(()=>{if(this.socket===ws&&!this.live){failed();ws.close()}},SOCKET_TIMEOUT);
   ws.onerror=()=>{failed();ws.close()};
   ws.onmessage=e=>{
    if(this.socket!==ws)return;
    const m=JSON.parse(e.data);
    if(m.type==='state'){
     if(!m.room?.players?.some(p=>p.id===m.self&&Number.isFinite(p.durability))){failed();ws.close();return}
     clearTimeout(timeout);this.failures=0;this.live=true;this.self=m.self;this.serverOffset=m.now-Date.now();this.room=m.room;
     if(guest)sessionStorage.tzgFlight=m.self.slice(6);
     if(!m.room?.players.length)ws.close();
    }
    if(m.type==='flight-correction'||m.type==='travel-approved')this.flightMessage?.(m);
    if(m.type==='notice')this.notice?.(m.message);
   };
   ws.onclose=failed;
  }catch{
   if(generation===this.generation)this.failures++;
  }finally{
   if(this.generation===generation){this.pending=false;this.retry=performance.now()+Math.min(12000,2000*Math.max(1,this.failures))}
  }
 }
}

export function stellarSession({flight,surface,crew,hud,notice,temporal,correct,travel,warning=()=>{}}){
 const solo=new Solo();solo.notice=text=>notice.show(text);
 let last=-Infinity,previous='',socket,net,waiting=0,previousPilot,lastPosition,lastContact=-Infinity;
 function receive(m){
  if(!net?.room||net.room.id!==m.room||net.shipLoss)return;
  if(m.type==='travel-approved')travel(m.body);
  else if(!flight.nav&&!temporal?.())correct(m.track);
  last=-Infinity;
 }
 function transmit(force=false,flags={}){
  if(!net?.room||net.shipLoss||net.socket?.readyState!==1)return;
  const now=performance.now(),warp=temporal?.()||(flight.nav?.kind==='warp'?flight.nav.b.id:null);
  const body=surface.active&&!warp?surface.body.id:null;
  const key=warp||body||flight.system;
  if(!force&&socket===net.socket&&key===previous&&now-last<(body&&surface.phase!=='gas'?10000:100))return;
  if(net.socket.bufferedAmount>16384)return;
  const pos=(body?surface.pos:flight.pos).toArray();
  // The alarm continues to apply damage while the ship is stationary.
  if(!force&&socket===net.socket&&key===previous&&now-last<5000&&lastPosition?.every((x,i)=>x===pos[i]))return;
  if(net.send({type:'flight',room:net.room.id,system:flight.system,body,warp,pos,q:flight.q.toArray(),...flags})){
   last=now;previous=key;socket=net.socket;lastPosition=pos;
  }
 }
 let warned=false;
 function clearWarning(){
  if(!warned)return;
  warned=false;
  if(net!==solo)net.pauseFlightRetry?.(false);
  warning(false);
 }
 function checkWarning(){
  const failures=net===solo?solo.failures:net.flightFailures||0;
  if(!failures){clearWarning();return}
  if(warned||failures<3)return;
  warned=true;
  const owner=net;
  if(owner!==solo)owner.pauseFlightRetry?.(true);
  warning(true,()=>{
   if(!warned||owner!==net)return;
   warned=false;
   if(owner===solo)solo.failures=0;
   else owner.flightFailures=0;
   waiting=0;
   if(owner===solo)solo.retry=0;
   else owner.pauseFlightRetry?.(false);
  });
 }
 // A phone switching networks can leave a dead WebSocket marked OPEN.
 globalThis.addEventListener?.('offline',()=>{
  if(net?.socket?.readyState!==1)return;
  if(net===solo&&solo.live)solo.close();
  else net.socket.close();
 });
 globalThis.addEventListener?.('online',()=>{
  if(!net||warned)return;
  if(net===solo)solo.retry=0;
  else if(net.room&&!net.socket&&!net.connecting){
   net.pauseFlightRetry?.(true);
   net.pauseFlightRetry?.(false);
  }
 });
 function update(active,multi,guest,destroyed){
  if(!active||multi?.entered){
   if(solo.socket||solo.pending||solo.failures)solo.close();
  }
  if(!active){clearWarning();flight.inHeatZone=false;if(net)hud(null,false);net=null;previousPilot=null;waiting=0;update.ready=false;return null}
  const next=multi?.entered?multi.network:solo;
  if(net!==next)clearWarning();
  net=next;
  net.flightMessage=receive;
  checkWarning();
  if(!warned&&net===solo)solo.connect(multi?.network,guest).catch(()=>{});
  const pilot=net.room?.players.find(p=>p.id===net.self);
  flight.inHeatZone=!!pilot?.heat&&!pilot.loss&&!destroyed;
  if(pilot!==previousPilot||pilot?.durability!==update.hp||pilot?.heat!==update.heat||pilot?.gas!==update.gas||pilot?.loss!==update.loss||destroyed||crew.onFoot!==update.foot){
   hud(pilot,!crew.onFoot&&!destroyed);previousPilot=pilot;update.hp=pilot?.durability;update.heat=pilot?.heat;update.gas=pilot?.gas;update.loss=pilot?.loss;update.foot=crew.onFoot;
  }
  const wasReady=update.ready;
  update.ready=net.socket?.readyState===1&&(net===solo?solo.live:!net.roomRecovery&&(!('snapshot' in net)||net.snapshot?.room?.id===net.room?.id))&&Number.isFinite(pilot?.durability);
  if(update.ready&&!wasReady&&flight.nav?.kind==='warp')last=-Infinity;
  if(update.ready)clearWarning();
  if(!update.ready){
   waiting||=performance.now();
   if(!warned&&performance.now()-waiting>4000){notice.show('Connecting to flight server…');waiting=performance.now()}
  }else{
   waiting=0;
   if(!destroyed)transmit();
  }
  return net;
 }
 return {update,contact(){const now=performance.now();if(now-lastContact>250){lastContact=now;transmit(true)}},get ready(){return update.ready},
  bookmark:()=>transmit(true,{bookmark:true}),
  restore:()=>transmit(true,{view:true}),
  debugTravel:(body,developer)=>!!developer&&net?.send({type:'developer-travel',body,developer}),
  test(token){
   if(!solo.room||!token)return false;
   const body=surface.active;
   transmit(true);
   return solo.send({type:'destroy-ship',developer:token,room:solo.room.id,epoch:solo.room.epoch,
    group:body?'body:'+surface.body.id:'space:'+flight.system,pos:(body?surface.pos:flight.pos).toArray(),q:flight.q.toArray(),parked:body&&surface.onGround});
  }};
}

