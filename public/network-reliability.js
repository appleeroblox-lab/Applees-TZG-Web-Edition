// Retry only safe reads, never password submissions, refresh-token rotation or mutations.
export const AUTH_TIMEOUT=25000, ACCESS_TIMEOUT=22000, SOCKET_TIMEOUT=25000;
export const retryableStatus=status=>status===408||status>=500;
export const accessMessage=kind=>({
 session:'Sign in again to verify multiplayer access.',
 denied:'This account is not authorized for multiplayer.',
 rate:'Too many connection attempts. Wait a moment and retry.',
 network:'Could not reach the multiplayer service. Check your connection and retry.'
}[kind]||'Multiplayer access could not be verified. Tap Retry Multiplayer.');
export const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function boundedToken(token,timeout=AUTH_TIMEOUT){
 let timer;
 try{return await Promise.race([Promise.resolve().then(token),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Account connection timed out.')),timeout)})]);}
 finally{clearTimeout(timer)}
}
export function accountFetch(config,fetcher=(...args)=>fetch(...args)){
 return async(input,options={})=>{
  const url=new URL(input?.url||input,config.url),method=(options.method||input?.method||'GET').toUpperCase();
  const safe=method==='GET'&&(url.pathname==='/auth/v1/user'||url.pathname.startsWith('/rest/v1/'));
  const external=options.signal||input?.signal;
  for(let attempt=0;;attempt++){
   const controller=new AbortController();let timedOut=false;
   const cancel=()=>controller.abort(external?.reason);
   const timer=setTimeout(()=>{timedOut=true;controller.abort()},AUTH_TIMEOUT);
   external?.addEventListener('abort',cancel,{once:true});if(external?.aborted)cancel();
   let retry=false;
   try{
    const response=await fetcher(input,{...options,signal:controller.signal});
    if(!safe||attempt||!retryableStatus(response.status)||external?.aborted)return response;
    retry=true;await response.body?.cancel().catch(()=>{});
   }catch(error){
    if(external?.aborted)throw error;
    if(safe&&!attempt)retry=true;
    else if(timedOut)throw Error(method+' '+url.origin+url.pathname+' — The account request timed out. Check your connection and retry.',{cause:error});
    else throw error;
   }finally{clearTimeout(timer);external?.removeEventListener('abort',cancel)}
   if(retry)await wait(650);
  }
 };
}
