import {supabaseConfig} from './supabase-config.js?v=61';
import {ACCESS_TIMEOUT,SOCKET_TIMEOUT} from './network-reliability.js?v=331';
const worker='https://tzg-multiplayer-beta.appleeroblox.workers.dev';
export async function probeHTTP(url,headers={},fetcher=fetch){
 const started=performance.now();
 try{
  const response=await fetcher(url,{headers,cache:'no-store',signal:AbortSignal.timeout(ACCESS_TIMEOUT)});
  return (response.ok?'OK':'HTTP '+response.status)+' · '+Math.round(performance.now()-started)+' ms';
 }catch(error){return (error?.name==='TimeoutError'?'Timed out':'Network or CORS error')+' · '+Math.round(performance.now()-started)+' ms'}
}
export function probeFlight(){
 return new Promise(resolve=>{
  let ws,timer,finished=false;const started=performance.now();
  function finish(text){if(finished)return;finished=true;clearTimeout(timer);if(ws?.readyState<2)ws.close();resolve(text+' · '+Math.round(performance.now()-started)+' ms')}
  try{
   ws=new WebSocket(worker.replace(/^https:/,'wss:')+'/solo',['tzg-beta','guest']);
   timer=setTimeout(()=>finish('Timed out'),SOCKET_TIMEOUT);
   ws.onmessage=event=>{try{const m=JSON.parse(event.data);if(m.type==='state'&&m.room?.players?.some(p=>p.id===m.self&&Number.isFinite(p.durability)))finish('OK · Flight state received')}catch{}};
   ws.onerror=()=>finish('WebSocket connection failed');ws.onclose=()=>finish('WebSocket closed before flight state');
  }catch{finish('WebSocket unavailable')}
 });
}
export function installNetworkDiagnostics(menu,root){
 const tab=document.createElement('button');tab.type='button';tab.id='debugNetworkTab';tab.textContent='Network Diagnostics';tab.setAttribute('aria-pressed','false');tab.onclick=()=>menu.tab('network');
 root.querySelector('nav').append(tab);
 const page=document.createElement('section');page.id='debugNetworkPage';page.hidden=true;
 page.innerHTML='<h2>Network Diagnostics</h2><p>Tests from this device. No account details or tokens are displayed. The flight test opens and immediately closes an isolated guest session.</p><div class="perfList"><p>Device: <strong data-result="device">—</strong></p><p>Account API: <strong data-result="auth">—</strong></p><p>Multiplayer HTTP: <strong data-result="worker">—</strong></p><p>Flight WebSocket: <strong data-result="flight">—</strong></p></div><button type="button">Run tests</button><p role="status"></p>';
 root.querySelector('#debugPerformancePage').after(page);
 const button=page.querySelector('button'),status=page.querySelector('[role=status]');
 const set=(key,value)=>page.querySelector('[data-result="'+key+'"]').textContent=value;
 button.onclick=async()=>{
  if(button.disabled||!menu.active)return;button.disabled=true;status.textContent='Testing…';
  set('device',navigator.onLine===false?'Offline':'Online (browser indicator)');
  for(const k of ['auth','worker','flight'])set(k,'Testing…');
  try{await Promise.all([
   probeHTTP(supabaseConfig.url+'/auth/v1/health',{apikey:supabaseConfig.publishableKey}).then(v=>set('auth',v)),
   probeHTTP(worker+'/health').then(v=>set('worker',v)),
   probeFlight().then(v=>set('flight',v))
  ]);status.textContent='Finished. A failed test does not identify an ISP block by itself.'}
  finally{button.disabled=false}
 };
}
