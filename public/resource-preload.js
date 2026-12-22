import {accountGate} from './account-gate.js?v=163';
import {installEntryPresentation} from './entry-presentation.js?v=213';

export const RESOURCE_MANIFEST='./source-manifest.json?v=322.8';
// Use the same cache keys as the release import map and asset references.
export function resourceURLs(manifest){
 const versions=manifest.fileVersions||{},versioned=new Set(manifest.versionedFiles||[]);
 return [...new Set(manifest.files.filter(file=>typeof file==='string'&&/^[\w./-]+$/.test(file)&&!file.startsWith('/')&&!file.split('/').includes('..')&&/\.(?:js|mjs|css|json|webmanifest|ttf|woff2?|png|jpe?g|webp|svg|gif|ogg|mp3|m4a|wav)$/i.test(file)).map(file=>'./'+file+(versions[file]!==undefined?'?v='+versions[file]:versioned.has(file)?'?v='+manifest.version:'')))]
}
async function readResource(url,{fetcher,signal,cache='default',timeout=15000}){
 const controller=new AbortController(),cancel=()=>controller.abort(),timer=setTimeout(cancel,timeout);
 signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
 try{
  const response=await fetcher(url,{signal:controller.signal,cache});
  if(!response.ok)throw Error('Resource unavailable');
  // Consume the whole response so the browser can store it in its HTTP cache.
  return await response.arrayBuffer();
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
export async function downloadResources({fetcher=globalThis.fetch,onProgress=()=>{},concurrency=6,deadlineMs=120000,requestTimeout=15000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),deadlineMs);
 let manifest=null,urls=[],downloaded=0,failed=0,next=0;
 const report=()=>onProgress({downloaded,failed,total:urls.length});
 try{
  manifest=JSON.parse(new TextDecoder().decode(await readResource(RESOURCE_MANIFEST,{fetcher,signal:controller.signal,cache:'no-store',timeout:requestTimeout})));
  if(!Array.isArray(manifest.files)||!Number.isFinite(Number(manifest.version)))throw Error('Invalid resource manifest');
  urls=resourceURLs(manifest);report();
  await Promise.all(Array.from({length:Math.min(concurrency,urls.length)},async()=>{
   while(!controller.signal.aborted&&next<urls.length){
    const url=urls[next++];
    try{await readResource(url,{fetcher,signal:controller.signal,timeout:requestTimeout});downloaded++}catch{failed++}
    report();
   }
  }));
 }catch{manifest=null}
 finally{clearTimeout(timer)}
 return {manifest,downloaded,failed:Math.max(failed,urls.length-downloaded),total:urls.length};
}
export function preloadLoginResources(doc=document,options={}){
 const root=accountGate(doc);
 // The same root remains mounted and visible throughout the authentication handoff.
 root.dataset.entry='welcome';root.dataset.resources='loading';
 const methods=root.querySelector('.entryMethods');methods?.setAttribute('inert','');
 const panel=doc.createElement('section');panel.className='loginResourcePanel';panel.setAttribute('aria-label','Resource download');
 panel.innerHTML='<div class="loginResourceStatus" role="status"><strong>Downloading resources…</strong><span class="loginResourceCount">0%</span></div><div class="loginResourceTrack" role="progressbar" aria-label="Resource download" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="loginResourceFill"></div></div>';
 root.append(panel);root.hidden=false;installEntryPresentation(root);
 const status=panel.querySelector('strong'),count=panel.querySelector('.loginResourceCount'),track=panel.querySelector('.loginResourceTrack'),fill=panel.querySelector('.loginResourceFill');
 const ready=downloadResources({...options,onProgress:({downloaded,failed,total})=>{
  const percent=total?Math.floor(downloaded/total*100):0;
  count.textContent=downloaded+' / '+total+' · '+percent+'%';fill.style.width=percent+'%';track.setAttribute('aria-valuenow',String(percent));
  options.onProgress?.({downloaded,failed,total});
 }}).then(result=>{
  status.textContent=result.manifest&&!result.failed?'Resources ready':'Some resources will load during play.';
  return result;
 });
 const finish=()=>{panel.remove();methods?.removeAttribute('inert');delete root.dataset.resources;root.entryPresentation?.welcome()};
 return {root,ready,finish};
}
