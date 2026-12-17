import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync('public/multiplayer.js','utf8');
const code=src.slice(src.indexOf(' let accessUser='),src.indexOf(' function renderMenu'));
const run=new Function('account','launch','network','openPanel','Date',`
 let approved=null,checking=null;
 const home={active:true,playChoiceOpen:true},menu={},refreshList=()=>{},notify=()=>{};
 ${code}
 return {checkAccess,launchRoom,resetAccess};
`);
let player={ready:false,user:{id:'a'},client:{}},calls=0,opened=0,now=0;
const launch={disabled:true,setAttribute(){},removeAttribute(){}};
const network={authorize:async()=>{if(++calls===1)throw Error('timeout');return true}};
const g=run(()=>player,launch,network,()=>opened++,{now:()=>now});
assert.equal(g.checkAccess(),false);player.ready=true;
await g.checkAccess();assert.equal(launch.disabled,false);assert.match(launch.textContent,/Retry/);
await g.checkAccess();assert.equal(calls,1);now=2100;
await Promise.all([g.checkAccess(),g.launchRoom(),g.launchRoom()]);
assert.equal(calls,2);assert.equal(opened,1);
network.authorize=async()=>false;await g.checkAccess(true);await g.launchRoom();assert.equal(opened,1);
let resolve;network.authorize=()=>new Promise(r=>resolve=r);
const pending=g.launchRoom();await Promise.resolve();g.resetAccess();player.guest=true;resolve(true);await pending;
assert.equal(launch.disabled,true);await g.launchRoom();assert.equal(opened,1);
player.guest=false;player.user.id='b';network.authorize=async()=>true;
await g.launchRoom();assert.equal(opened,2);console.log('PASS');
