import assert from 'node:assert/strict';
import {MultiplayerLobby} from '../multiplayer/worker.mjs';
import {MultiplayerNetwork} from '../public/multiplayer-network.js';
const originalTime=Date.now,originalFetch=globalThis.fetch;
let now=originalTime(),alarm,boot,allowed=false;
Date.now=()=>now;
globalThis.fetch=async (url,options)=>{
 if(options.redirect!=='manual')throw TypeError('Unsupported Workers redirect mode');
 assert.equal(url.pathname,'/rest/v1/rpc/tzg_debug_authorize');
 assert.equal(options.headers.Authorization,'Bearer test-only');
 if(allowed==='redirect')return new Response(null,{status:307,headers:{Location:'https://example.invalid/unexpected'}});
 return Response.json({authorized:allowed});
};
const sockets=['pilot','observer','far'].map(id=>({
 readyState:1,data:{id,name:id,messages:0,window:now,authUntil:now+60000},messages:[],
 deserializeAttachment(){return structuredClone(this.data)},serializeAttachment(v){this.data=v},
 send(v){this.messages.push(JSON.parse(v))},close(){this.readyState=3}
}));
const saved=new Map();
const ctx={getWebSockets:id=>sockets.filter(s=>!id||s.data.id===id),blockConcurrencyWhile(fn){boot=fn()},
 storage:{sql:{exec:()=>[]},get:key=>structuredClone(saved.get(key)),put:(key,v)=>saved.set(key,structuredClone(v)),getAlarm:()=>alarm,setAlarm:v=>alarm=v}};
const env={SUPABASE_URL:'https://example.invalid',SUPABASE_PUBLIC_KEY:'test'};
let server=new MultiplayerLobby(ctx,env);await boot;
const send=(index,message)=>server.webSocketMessage(sockets[index],JSON.stringify(message));
const state=(i=0)=>server.stateFor(sockets[i].data.id);
const pilot=(i=0)=>state(i).room.players.find(p=>p.id==='pilot');
try{
 await send(0,{type:'create'});
 const room=state().room.id;
 for(const i of [1,2])await send(i,{type:'join',id:room});
 for(const i of [0,1,2])await send(i,{type:'presence',location:'body:Mars',anchor:[i===2?5000:0,0,0]});
 const request={type:'destroy-ship',room,epoch:state().room.epoch,group:'body:Mars',pos:[0,4,0],q:[0,0,0,1],developer:'test-only',to:'observer'};
 await send(0,request);assert(!pilot().loss);
 assert.match(sockets[0].messages.at(-1).message,/permission required/);
 now+=3100;allowed='redirect';
 await send(0,request);assert(!pilot().loss);
 assert.match(sockets[0].messages.at(-1).message,/verification is unavailable/);
 now+=3100;allowed=true;
 await send(0,{...request,epoch:99});assert(!pilot().loss);
 await send(0,request);
 const loss=pilot().loss;
 assert(loss&&loss.reason==='Developer Test');
 assert.equal(alarm,now+5300);
 assert.deepEqual(pilot(1).loss.pos,request.pos);
 assert(!state(1).room.players.find(p=>p.id==='observer').loss);
 assert(pilot(2).loss.hidden&&!pilot(2).loss.pos);
 assert(!JSON.stringify([...saved.values(),sockets]).includes('test-only'));
 const client=new MultiplayerNetwork({});
 client.receiveState(state());assert.equal(client.shipLoss.id,loss.id);
 await send(0,{type:'respawn-ack',id:loss.id});assert(pilot().loss);
 await send(0,{type:'presence',location:'body:Earth',anchor:[0,0,0]});assert.equal(pilot().location,'body:Mars');
 sockets[0].readyState=3;await server.webSocketClose(sockets[0]);
 server=new MultiplayerLobby(ctx,env);await boot;sockets[0].readyState=1;
 await send(0,{type:'join',id:room});assert.equal(pilot().loss.id,loss.id);
 now=alarm;alarm=null;await server.alarm();
 assert(pilot().loss.ready);assert.equal(pilot().location,'body:Earth');
 assert.deepEqual(pilot().anchor,[0,0,0]);assert.equal(pilot(1).loss.hidden,true);
 await send(1,{type:'respawn-ack',id:loss.id});assert(pilot().loss);
 await send(0,{type:'respawn-ack',id:loss.id});assert(!pilot().loss);
 client.receiveState(state());assert(!client.shipLoss);
 console.log('PASS developer authorization, scoped ship loss, alarm, reconnect and Earth recovery');
}finally{globalThis.fetch=originalFetch;Date.now=originalTime}
