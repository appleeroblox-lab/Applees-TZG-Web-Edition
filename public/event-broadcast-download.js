// Resolve the APK advertised by the official studio website, without executing its JavaScript.
export const STUDIO_SITE='https://appleeroblox-lab.github.io/Applees-Space-Projects/';
const RELEASE_ROOT='https://github.com/appleeroblox-lab/Applees-Space-Projects/releases/download/';
const API_ROOT='https://api.github.com/repos/appleeroblox-lab/Applees-Space-Projects/releases/tags/';
function apkURL(value){
 try{
  const url=new URL(value,STUDIO_SITE);
  if(!url.href.startsWith(RELEASE_ROOT)||url.search||url.hash)return null;
  const parts=url.href.slice(RELEASE_ROOT.length).split('/');
  if(parts.length!==2||!parts[0].startsWith('mobile-')||!/^[-\w.]+\.apk$/i.test(parts[1]))return null;
  return url.href;
 }catch{return null}
}
export function advertisedAPK(source){
 // Accept a literal link or the current official site's versioned mobile project template.
 const mobile=source.match(/placeId\s*:\s*["']mobile["'][\s\S]*?\burl\s*:\s*(["'`])([^\n]*?)\1/);
 if(mobile){
  const version=source.match(/\b(?:const|let|var)\s+MOBILE_VERSION\s*=\s*["']([-\w.]+)["']/)?.[1];
  const value=mobile[2].replace(/\$\{MOBILE_VERSION\}/g,version||'');
  if(!value.includes('${'))return apkURL(value);
 }
 const literal=source.match(/https:\/\/github\.com\/appleeroblox-lab\/Applees-Space-Projects\/releases\/download\/mobile-[-\w.]+\/[-\w.]+\.apk\b/gi)||[];
 const candidates=[...new Set(literal.map(apkURL).filter(Boolean))];
 return candidates.length===1?candidates[0]:null;
}
export async function resolveAndroidDownload({fetcher=globalThis.fetch,signal}={}){
 const options={cache:'no-store',credentials:'omit',signal};
 const get=async(url,json=false)=>{
  const response=await fetcher(url,options);
  if(!response.ok)throw new Error('Download manifest unavailable');
  return json?response.json():response.text();
 };
 const html=await get(STUDIO_SITE);
 let url=advertisedAPK(html);
 if(!url){
  // Only load scripts hosted underneath the official website.
  const scripts=[...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)]
   .map(m=>new URL(m[1],STUDIO_SITE).href).filter(u=>u.startsWith(STUDIO_SITE));
  for(const script of scripts){
   try{url=advertisedAPK(await get(script));if(url)break}catch(error){if(signal?.aborted)throw error}
  }
 }
 if(!url)throw new Error('Official Android link unavailable');
 const tag=url.slice(RELEASE_ROOT.length).split('/')[0];
 const release=await get(API_ROOT+encodeURIComponent(tag),true);
 if(release.draft||release.tag_name!==tag||!release.assets?.some(a=>a.browser_download_url===url&&a.state==='uploaded'&&a.size>0))
  throw new Error('APK release asset unavailable');
 return url;
}
