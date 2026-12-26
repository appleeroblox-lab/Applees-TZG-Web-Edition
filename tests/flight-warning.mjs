import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {stellarSession} from '../public/stellar-session.js';
import {flightWarning} from '../public/flight-warning.js';
const {document}=parseHTML('<html><body><button id="under">Underlying control</button></body></html>');
const attempts=[],events=[];
let refresh=0;
class WS{
 constructor(){attempts.push(this);this.readyState=0}
 close(){this.readyState=3;this.onclose?.()}
 send(){}
}
Object.assign(globalThis,{document,WebSocket:WS,sessionStorage:{},location:{reload(){refresh++}}});
const panel=flightWarning(),vec={toArray:()=>[0,0,0]};
const api=stellarSession({flight:{pos:vec,q:vec},surface:{},crew:{},notice:{show(){}},hud(){},warning:(show,retry)=>{events.push(show);panel(show,retry)}});
const tick=()=>api.update(true,null,true,false);
const net=tick();
for(let i=1;i<=3;i++){
 const ws=attempts.at(-1);
 ws.onerror();ws.onclose();
 for(let f=0;f<50;f++)tick();
 assert.equal(attempts.length,i);
 assert.equal(net.failures,i);
 assert.equal(events.length,i===3?1:0);
 if(i!==3){net.retry=0;tick()}
}
const dialog=document.getElementById('flightConnectionWarning');
assert.equal(dialog.hidden,false);
assert.equal(dialog.querySelector('h2').textContent,'Unable to connect to server');
assert(!document.querySelector('dialog,.sinkInput'));
dialog.querySelector('.flightRefresh').click();assert.equal(refresh,1);
net.retry=0;
for(let i=0;i<80;i++)tick();
assert.equal(attempts.length,3,'no connection behind the warning');
dialog.querySelector('.achievementClose').click();tick();assert(dialog.hidden);
assert.equal(attempts.length,4);
attempts.at(-1).onerror();tick();assert(!dialog.hidden,'failed retry reopens warning');
assert.equal(attempts.length,4);
dialog.querySelector('.achievementClose').click();tick();assert(dialog.hidden);
net.retry=0;tick();const ws=attempts.at(-1);ws.readyState=1;
ws.onmessage({data:JSON.stringify({type:'state',self:'guest:me',room:{id:'a',players:[{id:'guest:me',durability:100}]},now:Date.now()})});
tick();assert(api.ready);assert.equal(net.failures,0);assert.deepEqual(events,[true,true]);
ws.close();tick();assert.equal(net.failures,0);
const multi={entered:true,network:{flightFailures:2,pauseFlightRetry(value){this.paused=value}}};
api.update(true,multi,false);assert(dialog.hidden);
multi.network.flightFailures=3;api.update(true,multi,false);assert(!dialog.hidden);
assert(multi.network.paused);
dialog.querySelector('.achievementClose').click();assert(!multi.network.paused);assert(dialog.hidden);
multi.network.flightFailures++;api.update(true,multi,false);assert(!dialog.hidden);
api.update(false,null,false);assert(dialog.hidden);
const total=attempts.length;
for(let i=0;i<6;i++)api.update(false,null,true);
assert.equal(attempts.length,total);
console.log('PASS three distinct failures, deduplication, dismissal, refresh, recovery and room retries');
