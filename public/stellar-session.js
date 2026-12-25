// Solo sockets are isolated by the Worker. Multiplayer uses the existing room socket.
class Solo {
 constructor(){this.retry=0;this.generation=0}
 close(){
  this.generation++;this.socket?.close();this.socket=this.room=null;this.live=false;this.pending=false;this.retry=0;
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
   const jwt=guest?'guest':await network?.token();
   if(!jwt||generation!==this.generation)return;
   const url=new URL('/solo',network?.endpoint||'https://tzg-multiplayer-beta.appleeroblox.workers.dev');
   url.protocol=url.protocol==='https:'?'wss:':'ws:';
   const protocols=['tzg-beta',jwt];
   if(guest&&sessionStorage.tzgFlight)protocols.push(sessionStorage.tzgFlight);
   const ws=this.socket=new WebSocket(url,protocols);
   this.live=false;
   const timeout=setTimeout(()=>{if(this.socket===ws&&!this.live)ws.close()},10000);
   ws.onmessage=e=>{
    if(this.socket!==ws)return;
    const m=JSON.parse(e.data);
    if(m.type==='state'){
     clearTimeout(timeout);this.live=true;this.self=m.self;this.serverOffset=m.now-Date.now();this.room=m.room;
     if(guest)sessionStorage.tzgFlight=m.self.slice(6);
     if(!m.room?.players.length)ws.close();
    }
    if(m.type==='flight-correction'||m.type==='travel-approved')this.flightMessage?.(m);
    if(m.type==='notice')this.notice?.(m.message);
   };
   ws.onclose=()=>{
    clearTimeout(timeout);this.live=this.socket===ws?false:this.live;
    if(this.socket!==ws)return;
    this.socket=null;this.retry=performance.now()+2000;
   };
  }finally{
   if(this.generation===generation){this.pending=false;this.retry=performance.now()+2000}
  }
 }
}

export function stellarSession({flight,surface,crew,hud,notice,temporal,correct,travel}){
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
 function update(active,multi,guest,destroyed){
  if(!active||multi?.entered){
   if(solo.socket||solo.pending)solo.close();
  }
  if(!active){flight.inHeatZone=false;if(net)hud(null,false);net=null;previousPilot=null;waiting=0;update.ready=false;return null}
  net=multi?.entered?multi.network:solo;
  net.flightMessage=receive;
  if(net===solo)solo.connect(multi?.network,guest).catch(()=>{});
  const pilot=net.room?.players.find(p=>p.id===net.self);
  flight.inHeatZone=!!pilot?.heat&&!pilot.loss&&!destroyed;
  if(pilot!==previousPilot||pilot?.durability!==update.hp||pilot?.heat!==update.heat||pilot?.gas!==update.gas||pilot?.loss!==update.loss||destroyed||crew.onFoot!==update.foot){
   hud(pilot,!crew.onFoot&&!destroyed);previousPilot=pilot;update.hp=pilot?.durability;update.heat=pilot?.heat;update.gas=pilot?.gas;update.loss=pilot?.loss;update.foot=crew.onFoot;
  }
  update.ready=net.socket?.readyState===1&&(net!==solo||solo.live)&&Number.isFinite(pilot?.durability);
  if(!update.ready){
   waiting||=performance.now();
   if(performance.now()-waiting>4000){notice.show('Connecting to flight server…');waiting=performance.now()}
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
