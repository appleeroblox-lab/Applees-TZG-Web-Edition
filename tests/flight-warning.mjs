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
for(let i=1;i<=3;i++){
 attempts.at(-1).onerror();tick();
 assert.equal(dialog.hidden,i<3,'each dismissal requires three fresh failures');
 assert.equal(net.failures,i);
 if(i<3){net.retry=0;tick()}
}
assert.equal(attempts.length,6);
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
assert.equal(multi.network.flightFailures,0);
for(let i=1;i<=3;i++){
 multi.network.flightFailures++;api.update(true,multi,false);assert.equal(dialog.hidden,i<3);
}
api.update(false,null,false);assert(dialog.hidden);
const total=attempts.length;
for(let i=0;i<6;i++)api.update(false,null,true);
assert.equal(attempts.length,total);
console.log('PASS three distinct failures, deduplication, dismissal, refresh, recovery and room retries');

// Disconnect in the tunnel, then resume the original paid navigation.
const {Flight,V}=await import('../public/flight.js');
const destination={id:'P',name:'P',system:'Proxima',r:66,pos:V(72000,0,0),solid:true};
const ship=new Flight([destination]);
ship.pos.set(0,0,5000);
ship.navigate(destination,'warp');
const nav=ship.nav;
assert.equal(nav.kind,'warp');
const signals=new EventTarget();
globalThis.addEventListener=signals.addEventListener.bind(signals);
const warp=stellarSession({flight:ship,surface:{},crew:{},notice:{show(){}},hud(){},warning:panel});
const step=()=>{const n=warp.update(true,null,true,false);if(warp.ready)ship.step(1/60);return n};
const accept=()=>{
 const socket=attempts.at(-1);
 socket.readyState=1;
 socket.onmessage({data:JSON.stringify({type:'state',self:'guest:me',room:{id:'warp',players:[{id:'guest:me',durability:100}]},now:Date.now()})});
};
const tunnel=step();accept();
for(let i=0;i<360;i++)step();
const elapsed=nav.elapsed;
signals.dispatchEvent(new Event('offline'));step();
assert(!warp.ready);
for(let i=0;i<3;i++){tunnel.retry=0;step();attempts.at(-1).onerror();step()}
assert(!dialog.hidden);
const count=attempts.length;
signals.dispatchEvent(new Event('online'));step();
assert.equal(attempts.length,count);
assert.equal(nav.elapsed,elapsed);
dialog.querySelector('.achievementClose').click();step();accept();step();
assert(warp.ready&&dialog.hidden&&ship.nav===nav&&nav.elapsed>elapsed);
for(let i=0;i<600&&ship.nav;i++)step();
assert.equal(ship.nav,null);assert.equal(ship.system,'Proxima');assert.equal(ship.event.type,'arrive');
console.log('PASS warp reconnect resumes the same trip and reaches its destination');
const {installLocalization,systemText}=await import('../public/localization.js');
const locale=installLocalization(document,{storage:{getItem(){return null},setItem(){}}});
panel(true,()=>{});
const labels=()=>[...dialog.querySelectorAll('h2,p,.flightRefresh')].map(n=>n.textContent).concat(dialog.querySelector('.achievementClose').getAttribute('aria-label'));
const english=labels();
for(const lang of ['my','ja','fr','th','en']){
 locale.setLanguage(lang);
 const expected=english.map(t=>systemText(t,lang));
 if(lang!=='en')assert(expected.every((t,i)=>t!==english[i]));
 assert.deepEqual(labels(),expected);
}
locale.dispose();
console.log('PASS all five system languages, including the close button label');
