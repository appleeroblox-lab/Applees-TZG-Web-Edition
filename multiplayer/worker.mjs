import {recordFoot,requestLift} from './lifts.mjs';
import {advance,MAX_HP,reset,sample,zones} from './thermal.mjs';
import {motionIssue} from '../public/singularity-motion.js';
export const BACKEND_VERSION = 'multiplayer-v10';
const HOUR=3600000, LEASE=100000, GRACE=45000, MAX_MESSAGE=20000;
const limits=(value,maximum,fallback)=>Math.max(1,Math.min(maximum,Number.parseInt(value)||fallback));
const short=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max;
const finiteAnchor=(anchor)=>Array.isArray(anchor)&&anchor.length===3&&anchor.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e13);

const RESPAWN_MS=5300;
const rangeFor=group=>group.startsWith('space:')?30000:1200;
const near=(a,b,range)=>finiteAnchor(a)&&finiteAnchor(b)&&Math.hypot(...a.map((x,i)=>x-b[i]))<=range;

function visibleLoss(player,viewer){
 const loss=player.loss;
 if(!loss)return;
 const {id,at,respawnAt,reason}=loss;
 if(player===viewer)return {id,at,respawnAt,reason,ready:loss.ready};
 if(!loss.ready&&viewer?.location===player.location&&near(viewer.anchor,loss.pos,rangeFor(player.location)*1.25))return loss;
 // Hide stale direct peer poses without disclosing distant ship coordinates.
 return {id,hidden:true};
}

async function developerDenial(env,token){
 if(!short(token,8192))return 'Sign in to Developer Options again.';
 if(!env.SUPABASE_PUBLIC_KEY||!env.SUPABASE_URL)return 'Developer verification is unavailable.';
 try{
  const response=await fetch(new URL('/rest/v1/rpc/tzg_debug_authorize',env.SUPABASE_URL),{
   // Workers supports manual redirects. Never forward the developer token to a redirect.
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(5000),
   headers:{apikey:env.SUPABASE_PUBLIC_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify({p_command:null})
  });
  if(response.status===401)return 'Developer session expired. Sign in again.';
  if(response.status===403)return 'Developer permission required.';
  if(!response.ok)return 'Developer verification is unavailable.';
  return (await response.json())?.authorized===true?null:'Developer permission required.';
 }catch{return 'Could not reach developer verification. Try again.'}
}

export class Lobby {
 constructor(storage,env){this.rooms=storage;this.capacity=limits(env.MAX_ROOM_PLAYERS,10,5);this.maximum=limits(env.MAX_ROOMS,5,2)}
 remove(id,now){
  for(const room of this.rooms){
   room.players=room.players.filter(p=>p.id!==id);
   this.elect(room,now);
  }
  this.rooms.splice(0,this.rooms.length,...this.rooms.filter(r=>r.players.length));
 }
 prune(now){
  this.rooms.splice(0,this.rooms.length,...this.rooms.filter(r=>r.expires>now));
  for(const room of this.rooms){
   room.players=room.players.filter(p=>p.until>now);
   for(const p of room.players)if(p.connected&&p.last+LEASE<=now)p.connected=false;
   this.elect(room,now);
  }
  this.rooms.splice(0,this.rooms.length,...this.rooms.filter(r=>r.players.length));
 }
 elect(room,now){
  const live=room.players.filter(p=>p.connected&&p.last+LEASE>now);
  if(live.some(p=>p.id===room.host&&p.foreground))return;
  const chosen=live.sort((a,b)=>Number(b.foreground)-Number(a.foreground)||((b.capability||0)-(a.capability||0))||((a.ping??999)-(b.ping??999))||a.joined-b.joined)[0];
  if(chosen&&chosen.id!==room.host){room.host=chosen.id;room.epoch++}
 }
 join(user,id,now,create=false){
  this.prune(now);
  let room=this.rooms.find(r=>r.id===id);
  const current=this.rooms.find(r=>r.players.some(p=>p.id===user.id));
  if(create&&current)return current;
  if(create){
   if(this.rooms.length>=this.maximum)throw Error('All experimental server slots are occupied.');
   const roomId=crypto.randomUUID();
   room={id:roomId,name:'Global Server '+roomId.slice(0,6).toUpperCase(),scope:'global',created:now,expires:now+HOUR,host:user.id,epoch:1,players:[]};
   this.rooms.push(room);
  }
  if(!room)throw Error('This server has expired or closed.');
  if(room.kicked?.includes(user.id))throw Error('The host removed you from this server.');
  if(current&&current!==room)throw Error('Leave your current experimental server first.');
  let p=room.players.find(p=>p.id===user.id);
  if(!p){
   if(room.players.length>=this.capacity)throw Error('This server is full.');
   p={id:user.id,name:user.name,username:user.username,avatar:user.avatar,verified:user.verified===true,joined:now,location:'',anchor:null,foreground:true};
   room.players.push(p);
  }
  Object.assign(p,{name:user.name,username:user.username,avatar:user.avatar,verified:user.verified===true,connected:true,last:now,until:now+LEASE+GRACE});
  this.elect(room,now);return room;
 }
 quickJoin(user,now){
  this.prune(now);
  const room=this.rooms.find(r=>r.players.some(p=>p.id===user.id))||
   this.rooms.filter(r=>!r.kicked?.includes(user.id)&&r.players.length<this.capacity&&r.players.some(p=>p.connected)).sort((a,b)=>b.players.length-a.players.length||a.created-b.created)[0];
  if(room)return this.join(user,room.id,now);
  throw Error(this.rooms.length>=this.maximum?'All server are full now, Multiplayer Unavailable.':'No active multiplayer server found.');
 }
 disconnect(id,now){
  for(const r of this.rooms){
   const p=r.players.find(p=>p.id===id);if(!p)continue;
   p.connected=false;p.until=now+GRACE;this.elect(r,now);
  }
 }
 summary(room){
  const counts=Object.create(null);
  for(const p of room.players)if(p.connected&&p.location)counts[p.location]=(counts[p.location]||0)+1;
  return {id:room.id,name:room.name,scope:room.scope||'global',host:room.players.find(p=>p.id===room.host)?.name||'Electing host',count:room.players.filter(p=>p.connected).length,full:room.players.length>=this.capacity,capacity:this.capacity,expires:room.expires,locations:counts};
 }
}

const origins=env=>(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim());
const json=(body,status=200,origin='')=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...(origin?{'Access-Control-Allow-Origin':origin,Vary:'Origin'}:{})}});
async function authenticate(token,env){
 if(!short(token,8192)||!env.SUPABASE_URL||!env.SUPABASE_PUBLIC_KEY)return null;
 const response=await fetch(new URL('/auth/v1/user',env.SUPABASE_URL),{headers:{Authorization:'Bearer '+token,apikey:env.SUPABASE_PUBLIC_KEY},signal:AbortSignal.timeout(8000)});
 if(response.status===401)throw Object.assign(Error('Session expired'),{status:401});
 if(response.status===403)return null;
 if(!response.ok)throw Error('Authentication service unavailable');
 const u=await response.json();
 if(!short(u.id,80)||u.is_anonymous===true)return null;
 let profile;
 try{
  const result=await fetch(new URL('/rest/v1/rpc/tzg_player_profile',env.SUPABASE_URL),{
   method:'POST',headers:{Authorization:'Bearer '+token,apikey:env.SUPABASE_PUBLIC_KEY,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(6000)
  });
  if(result.status===401)throw Object.assign(Error('Session expired'),{status:401});
  if(result.status===403)return null;
  if(!result.ok)throw Error('Profile service unavailable');
  profile=await result.json();
  if(!profile||typeof profile!=='object'||Array.isArray(profile))return null;
 }catch(error){throw error}
 const name=String(profile?.display_name||u.user_metadata?.display_name||u.user_metadata?.full_name||u.user_metadata?.name||'Pilot').replace(/[\p{C}]/gu,'').trim().slice(0,40)||'Pilot';
 let expiry=Date.now()+HOUR;
 try{const payload=token.split('.')[1].replaceAll('-','+').replaceAll('_','/');const exp=JSON.parse(atob(payload)).exp;if(Number.isFinite(exp))expiry=Math.min(exp*1000,expiry)}catch{}
 return {id:u.id,name,verified:profile?.verified===true,username:typeof profile?.username==='string'?profile.username.slice(0,40):'',avatar:typeof profile?.avatar==='string'&&profile.avatar.startsWith('https://')?profile.avatar.slice(0,512):'',authUntil:expiry};
}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get('Origin')||'';
  if(url.pathname==='/health')return json({version:BACKEND_VERSION,enabled:env.BETA_ENABLED==='true'},200,origins(env).includes(origin)?origin:'');
  if(!origins(env).includes(origin)||!origin)return json({error:'Origin unavailable.'},403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Authorization',Vary:'Origin'}});
  const solo=url.pathname==='/solo';
  if(!solo&&env.BETA_ENABLED!=='true')return json({error:'Experimental multiplayer is disabled.'},503,origin);
  if(request.method!=='GET'||!['/access','/socket','/solo'].includes(url.pathname))return json({error:'Not found.'},404,origin);
  const protocols=(request.headers.get('Sec-WebSocket-Protocol')||'').split(',').map(s=>s.trim());
  if(url.pathname!=='/access'&&(request.headers.get('Upgrade')?.toLowerCase()!=='websocket'||protocols[0]!=='tzg-beta'))return json({error:'WebSocket required.'},426,origin);
  try{
   const token=url.pathname!=='/access'?protocols[1]:request.headers.get('Authorization')?.replace(/^Bearer /,'');
   const guest=solo&&token==='guest';
   const key=guest&&/^[a-f0-9-]{36}$/.test(protocols[2])?protocols[2]:crypto.randomUUID();
   const user=guest?{id:'guest-'+key,name:'Guest',authUntil:Date.now()+HOUR}:await authenticate(token,env);
   if(user&&solo)user.solo=true;
   if(!user)return json({error:'This account does not have multiplayer beta access.'},403,origin);
   if(url.pathname==='/access')return json({version:BACKEND_VERSION,authorized:true},200,origin);
   const relay=new Request('https://internal/socket',{headers:{Upgrade:'websocket','X-Beta-User':encodeURIComponent(JSON.stringify(user))}});
   return await env.LOBBY.getByName(solo?'solo:'+user.id:'experimental-beta').fetch(relay);
  }catch(error){return error?.status===401?json({error:'Sign in again to verify multiplayer access.'},401,origin):json({error:'Multiplayer signaling is temporarily unavailable.'},503,origin)}
 }
};

export class MultiplayerLobby {
 constructor(ctx,env){
  this.systems=zones(Number(env.STELLAR_RADIUS_SCALE)>0?Number(env.STELLAR_RADIUS_SCALE):undefined);
  this.ctx=ctx;this.env=env;this.motion=new WeakMap();
  ctx.blockConcurrencyWhile(async()=>{
   const state=await ctx.storage.get('rooms')||[];
   this.lobby=new Lobby(state,env);
   ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS player_reports (room TEXT, reporter TEXT, target TEXT, reason TEXT, created INTEGER, PRIMARY KEY (room, reporter, target))');
   ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS ship_state (pilot TEXT PRIMARY KEY, snapshot TEXT NOT NULL)');
   ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS usage (day INTEGER PRIMARY KEY, count INTEGER NOT NULL)');
  });
 }
 quota(limit=35000){
  const day=Math.floor(Date.now()/86400000);
  const row=[...this.ctx.storage.sql.exec('SELECT count FROM usage WHERE day=?',day)][0];
  this.signalingEventsToday=row?.count||0;
  if(this.signalingEventsToday>=limit)return false;
  this.signalingEventsToday++;
  this.ctx.storage.sql.exec('INSERT INTO usage VALUES (?,1) ON CONFLICT(day) DO UPDATE SET count=count+1',day);
  if(!row)this.ctx.storage.sql.exec('DELETE FROM usage WHERE day<?',day-1);
  return true;
 }
 send(ws,value){try{ws.send(JSON.stringify(value))}catch{}}
 peers(id){return this.ctx.getWebSockets(id)}
 stateFor(user){
  const l=this.lobby,room=l.rooms.find(r=>r.players.some(p=>p.id===user));
  const viewer=room?.players.find(p=>p.id===user);
  return {type:'state',liftEnabled:true,lift:room?.lifts?.[viewer?.location],shipLossEnabled:true,poseRelay:true,self:user,now:Date.now(),rooms:l.rooms.map(r=>l.summary(r)),maxRooms:l.maximum,signalingEventsToday:this.signalingEventsToday,room:room?{...l.summary(room),hostId:room.host,epoch:room.epoch,created:room.created,players:room.players.filter(p=>p.connected).sort((a,b)=>a.joined-b.joined).map(player=>{const {id,name,username,avatar,verified,device,level,location,anchor,foreground,joined,ping}=player;return {id,name,username,avatar,verified,device,level,location,anchor,foreground,joined,ping:ping===999?null:ping,durability:player.hp??MAX_HP,heat:!!player.heat,gas:!!player.gas,loss:visibleLoss(player,viewer)}})}:null};
 }
 broadcast(){
  for(const ws of this.ctx.getWebSockets()){
   const state=ws.deserializeAttachment();if(state)this.send(ws,this.stateFor(state.id));
  }
 }
 saveShip(p){
  // Only retain damage and pending recovery outside a room. No client payloads.
  if((p.hp??MAX_HP)===MAX_HP&&!p.loss){
   this.ctx.storage.sql.exec('DELETE FROM ship_state WHERE pilot=?',p.id);return;
  }
  this.ctx.storage.sql.exec('INSERT OR REPLACE INTO ship_state VALUES (?,?)',p.id,
   JSON.stringify({hp:p.hp,loss:p.loss,location:p.loss?p.location:undefined}));
 }
 restoreShip(p){
  if(p.hp!==undefined||p.loss)return;
  const saved=[...this.ctx.storage.sql.exec('SELECT snapshot FROM ship_state WHERE pilot=?',p.id)][0];
  if(!saved?.snapshot)return;
  Object.assign(p,JSON.parse(saved.snapshot));
  if(p.loss&&p.loss.respawnAt<=Date.now()){
   reset(p);p.loss.ready=true;p.location='body:Earth';p.anchor=[0,0,0];
  }
 }
 async persist(){
  await this.ctx.storage.put('rooms',this.lobby.rooms);
  if(this.lobby.rooms.length){
   const next=Math.min(Date.now()+30000,...this.lobby.rooms.flatMap(r=>r.players.map(p=>p.loss?(p.loss.ready?Infinity:p.loss.respawnAt):p.nextHit||Infinity)));
   const alarm=await this.ctx.storage.getAlarm();
   if(alarm==null||next<alarm)await this.ctx.storage.setAlarm(next);
  }
 }
 async fetch(request){
  if(!this.quota()||this.ctx.getWebSockets().length>=30)return new Response('Experimental capacity reached',{status:503});
  const user=JSON.parse(decodeURIComponent(request.headers.get('X-Beta-User')));
  if(this.peers(user.id).length)return new Response('Account already connected',{status:409});
  const [client,server]=Object.values(new WebSocketPair());
  this.ctx.acceptWebSocket(server,[user.id]);
  server.serializeAttachment({...user,window:0,messages:0});
  const current=this.lobby.rooms.find(r=>r.players.some(p=>p.id===user.id));
  this.lobby.prune(Date.now());
  if(user.solo){
   const room=this.lobby.join(user,null,Date.now(),true);
   this.lobby.join(user,room.id,Date.now());
   this.restoreShip(room.players[0]);
   room.expires=Date.now()+2*HOUR;
   await this.persist();this.broadcast();
  }else if(current?.players.some(p=>p.id===user.id)&&this.lobby.rooms.includes(current)){
   this.lobby.join(user,current.id,Date.now());
   await this.persist();this.broadcast();
  }else this.send(server,this.stateFor(user.id));
  return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':'tzg-beta'}});
 }
 breakShip(p,reason,now){
  const {q,system,body,local}=p.track;
  const pos=local??p.track.pos;
  p.location=local?'body:'+body:'space:'+system;p.anchor=pos;p.hp=0;p.nextHit=0;p.heat=0;p.gas=0;
  p.loss={id:crypto.randomUUID(),at:now,respawnAt:now+RESPAWN_MS,reason,pos,q,parked:false,ready:false};
  this.motion.delete(p);
 }
 async flight(ws,a,m,now){
  const room=this.lobby.rooms.find(r=>r.players.some(p=>p.id===a.id));
  const p=room?.players.find(p=>p.id===a.id);
  if(!p?.connected||p.loss||p.last+LEASE<=now||room.expires<=now||room.id!==m.room||
     !finiteAnchor(m.pos)||!Array.isArray(m.q)||m.q.length!==4||!m.q.every(Number.isFinite)||
     Math.abs(Math.hypot(...m.q)-1)>.04)return;
  const before=p.hp,hot=!!p.heat,gas=!!p.gas;
  const frame=sample(p,m,now,this.systems);
  if(!frame){
   if(p.track&&!m.warp&&now-(p.rejectedAt||0)>1000){
    p.rejectedAt=now;
    this.send(ws,{type:'flight-correction',room:room.id,track:p.track});
   }
   return;
  }
  if(a.solo){
   p.last=now;p.until=now+LEASE+GRACE;
   p.location=m.body?'body:'+m.body:'space:'+m.system;p.anchor=m.pos;
  }
  const reason=frame.impact||advance(p,now,frame.heat,frame.gas||0);
  if(reason)this.breakShip(p,reason,now);
  const changed=before!==p.hp||hot!==!!p.heat||gas!==!!p.gas;
  // Checkpoint on zone changes, damage and heartbeat. Live poses stay in memory.
  if(changed)this.saveShip(p);
  if(changed||now-(p.checkpoint||0)>15000){
   p.checkpoint=now;await this.persist();
  }
  if(changed){
   for(const peer of room.players)for(const socket of this.peers(peer.id))
    this.send(socket,this.stateFor(peer.id));
  }
 }
 async webSocketMessage(ws,message){
  const a=ws.deserializeAttachment(),now=Date.now();
  if(a&&a.authUntil<=now){ws.close(1008,'Sign-in needs renewal');return}
  if(!a||typeof message!=='string'||message.length>MAX_MESSAGE){ws.close(1008,'Invalid message');return}
  let m;try{m=JSON.parse(message)}catch{return}
  if(!m||typeof m!=='object')return;
  if(m.type==='lift-foot'&&!a.solo){
   const room=this.lobby.rooms.find(r=>r.id===m.room&&r.expires>now);
   if(room&&message.length<260&&now-(a.footAt??0)>=75){
    a.footAt=now;ws.serializeAttachment(a);
    recordFoot(room.players.find(p=>p.id===a.id),m,now);
   }
   return;
  }
  if(m.type==='flight'){
   if(message.length>1024)return;
   if(now-(a.flightWindow||0)>=1000){a.flightWindow=now;a.samples=0}
   if((a.samples=(a.samples||0)+1)>24)return;
   ws.serializeAttachment(a);
   return this.flight(ws,a,m,now);
  }
  if(now-a.window>=10000){a.window=now;a.messages=0}
  if(++a.messages>70){ws.close(1008,'Experimental request limit');return}
  ws.serializeAttachment(a);
  if(a.solo&&!['destroy-ship','respawn-ack','developer-travel'].includes(m.type))return;
  if(m.type==='relay-pose'){
   if(now-(a.relayAt??0)<900||message.length>7000)return;
   a.relayAt=now;ws.serializeAttachment(a);
   this.relayPose(a.id,m,now);
   return;
  }
  if(!this.quota()){ws.close(1008,'Experimental request limit');return}
  this.lobby.prune(now);
  const room=this.lobby.rooms.find(r=>r.players.some(p=>p.id===a.id));
  const p=room?.players.find(p=>p.id===a.id);
  try{
   if(m.type==='lift'){
    if(!requestLift(room,p,m,now))return this.send(ws,{type:'notice',message:'Elevator unavailable. Check the landing or car.'});
    await this.persist();this.broadcast();return;
   }
   if(m.type==='developer-travel'){
    if(!p?.connected||p.loss||!short(m.body,120)||now-(a.travelAt||0)<1000)return;
    a.travelAt=now;ws.serializeAttachment(a);
    if(await developerDenial(this.env,m.developer))return;
    if(p.connected&&!p.loss&&room.players.includes(p)&&ws.readyState===1){
     p.debugTarget=m.body;
     this.send(ws,{type:'travel-approved',room:room.id,body:m.body});
    }
    return;
   }
   if(m.type==='destroy-ship'){
    const deny=reason=>this.send(ws,{type:'notice',message:'Ship test declined. '+reason});
    if(!p?.connected||p.last+LEASE<=now)return deny('Reconnect to the multiplayer server.');
    if(p.loss)return deny('Your ship is already respawning.');
    if(m.room!==room.id||m.epoch!==room.epoch)return deny('Server changed. Retry once connected.');
    if(m.group!==p.location||!/^(body|space):.+/.test(p.location)||
       !near(m.pos,p.anchor,rangeFor(p.location)*1.25))return deny('Ship location is still syncing. Retry after travel.');
    if(!Array.isArray(m.q)||m.q.length!==4||!m.q.every(Number.isFinite)||
       Math.abs(Math.hypot(...m.q)-1)>.04)return deny('Ship orientation is invalid.');
    if(a.lastTest&&now-a.lastTest<3000)return deny('Wait three seconds between tests.');
    const recent=this.motion.get(p);
    if(recent&&recent.group===p.location&&now-recent.time<1500&&recent.mode!=='ship')return deny('Board your ship first.');
    a.lastTest=now;ws.serializeAttachment(a);
    // Only the authenticated socket's own ship is eligible. Never retain the developer credential.
    const denial=await developerDenial(this.env,m.developer);
    if(denial)return deny(denial);
    const at=Date.now();
    if(!this.lobby.rooms.includes(room)||!room.players.includes(p)||!p.connected||p.loss||
       ws.readyState!==1||room.epoch!==m.epoch||p.location!==m.group||room.expires<=at||
       a.authUntil<=at||p.last+LEASE<=at||!near(m.pos,p.anchor,rangeFor(p.location)*1.25))return deny('Your session or ship position changed. Retry when stationary.');
    p.loss={id:crypto.randomUUID(),at,respawnAt:at+RESPAWN_MS,reason:'Developer Test',
     pos:m.pos,q:m.q,parked:m.parked===true,ready:false};
    this.motion.delete(p);this.saveShip(p);
    await this.persist();this.broadcast();return;
   }
   if(m.type==='respawn-ack'&&p?.loss?.ready&&m.id===p.loss.id){
    delete p.loss;this.motion.delete(p);this.saveShip(p);
    await this.persist();this.broadcast();return;
   }
   if(m.type==='list'){this.send(ws,this.stateFor(a.id));return}
   if(m.type==='quick')this.lobby.quickJoin(a,now);
   else if(m.type==='create'||m.type==='join')this.lobby.join(a,m.id,now,m.type==='create');
   else if(m.type==='leave')this.lobby.remove(a.id,now);
   else if(['transfer','kick','report'].includes(m.type)&&p){
    const target=room.players.find(peer=>peer.id===m.to&&peer.connected&&peer.id!==a.id);
    if(!target)throw Error('That player is no longer in this server.');
    if(m.type==='report'){
     const reason=typeof m.reason==='string'?m.reason.trim():'';
     if(!short(reason,300))throw Error('Enter a report reason up to 300 characters.');
     this.ctx.storage.sql.exec('INSERT OR IGNORE INTO player_reports VALUES (?,?,?,?,?)',room.id,a.id,target.id,reason,now);
     this.send(ws,{type:'notice',message:'Player report submitted.'});return;
    }
    if(room.host!==a.id)throw Error('Only the host can manage server players.');
    if(m.type==='transfer'){room.host=target.id;room.epoch++}
    else{
     (room.kicked??=[]).push(target.id);
     for(const peer of this.peers(target.id))this.send(peer,{type:'removed',message:'The host removed you from this server.'});
     this.lobby.remove(target.id,now);
    }
   }
   else if(m.type==='presence'&&p&&short(m.location,100)&&finiteAnchor(m.anchor)){
    if(p.loss){
     // Keep the session alive during recovery without accepting a new location.
     p.last=now;p.until=now+LEASE+GRACE;return;
    }
    Object.assign(p,{location:m.location,anchor:m.anchor,foreground:m.foreground!==false,last:now,until:now+LEASE+GRACE,connected:true,
     device:['PC','Mobile','Tablet'].includes(m.device)?m.device:'Unknown',level:limits(m.level,100,1),capability:Math.max(0,Math.min(32,Number(m.capability)||0)),ping:Math.max(0,Math.min(999,Number(m.ping)||999))});
    this.lobby.elect(room,now);
   }else if(m.type==='signal'&&p&&short(m.to,80)&&m.epoch===room.epoch&&m.to!==a.id){
    const target=room.players.find(row=>row.id===m.to&&row.connected&&row.location===p.location&&p.location);
    const s=m.signal;
    const valid=s&&((['offer','answer'].includes(s.type)&&short(s.sdp,17500))||(s.type==='ice'&&short(s.candidate?.candidate,1500)&&(s.candidate.sdpMid===null||typeof s.candidate.sdpMid==='string')&&(s.candidate.sdpMLineIndex===null||Number.isInteger(s.candidate.sdpMLineIndex))));
    if(target&&valid)for(const peer of this.peers(target.id))this.send(peer,{type:'signal',from:a.id,epoch:room.epoch,signal:s});
    return;
   }else return;
   if(!p&&['create','join','quick'].includes(m.type)){
    const joined=this.lobby.rooms.flatMap(r=>r.players).find(row=>row.id===a.id);
    if(joined)this.restoreShip(joined);
   }
   await this.persist();this.broadcast();
  }catch(error){this.send(ws,{type:'error',message:error.message||'Multiplayer request failed.'})}
 }
 relayPose(id,message,now){
  const {packet,to,epoch}=message;
  if(!Array.isArray(packet)||![7,8].includes(packet.length)||!Array.isArray(to)||to.length>9||!finiteAnchor(packet[2]))return;
  const room=this.lobby.rooms.find(room=>room.expires>now&&room.players.some(p=>p.id===id));
  const sender=room?.players.find(p=>p.id===id);
  if(sender?.loss||!sender?.connected||sender.last+LEASE<=now||epoch!==room.epoch||!sender.location||sender.location!==packet[1])return;
  const [sequence,group,pos,q,mode,state,paint]=packet;
  if(!Number.isSafeInteger(sequence)||sequence<0||!paint||typeof paint!=='object'||Array.isArray(paint))return;
  const previous=this.motion.get(sender);
  const issue=motionIssue(previous,{group,pos,q,mode,state},now);
  if(issue){
   // A motion outlier is evidence for review only. Never issue strikes from lag.
   if(!previous?.logged||now-previous.logged>10000){
    console.warn(JSON.stringify({system:'Singularity',action:'drop',id,issue,now}));
    this.motion.set(sender,{...previous,logged:now});
   }
   return;
  }
  this.motion.set(sender,{group,pos,mode,state,time:now,logged:previous?.logged});
  const range=sender.location.startsWith('space:')?30000:1200;
  const distanceTo=anchor=>Math.hypot(...anchor.map((n,i)=>n-packet[2][i]));
  if(!finiteAnchor(sender.anchor)||distanceTo(sender.anchor)>range*1.25)return;
  const recipients=room.players.filter(p=>p.id!==id&&to.includes(p.id)&&p.connected&&p.last+LEASE>now&&p.location===sender.location&&finiteAnchor(p.anchor)&&distanceTo(p.anchor)<=range*1.25);
  if(!recipients.length||!this.quota(25000))return;
  for(const player of recipients)for(const socket of this.peers(player.id))this.send(socket,{type:'relay-pose',from:id,epoch,packet});
 }
 async webSocketClose(ws){
  const a=ws.deserializeAttachment();if(!a)return;
  if(this.peers(a.id).some(peer=>peer!==ws&&peer.readyState===1))return;
  this.lobby.disconnect(a.id,Date.now());await this.persist();this.broadcast();
 }
 async webSocketError(ws){await this.webSocketClose(ws)}
 async alarm(){
  const now=Date.now();
  for(const ws of this.ctx.getWebSockets())if(ws.deserializeAttachment()?.authUntil<=now)ws.close(1008,'Sign-in needs renewal');
  this.lobby.prune(now);
  for(const room of this.lobby.rooms)for(const p of room.players){
   if(!p.loss&&p.nextHit&&p.nextHit<=now){
    const reason=advance(p,now);
    if(reason)this.breakShip(p,reason,now);
    this.saveShip(p);
   }
   if(p.loss&&!p.loss.ready&&p.loss.respawnAt<=now){
    reset(p);
    p.loss.ready=true;p.location='body:Earth';p.anchor=[0,0,0];
    this.motion.delete(p);this.saveShip(p);
   }
  }
  await this.persist();this.broadcast();
 }
}

