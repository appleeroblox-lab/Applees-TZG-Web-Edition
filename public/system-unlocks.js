// Stable progression IDs are shared with the server catalogue. Sol is always free.
export const SYSTEM_ORDER=['Proxima','TRAPPIST-1','Beyond','Nebulae','Procedural','Galaxy:Andromeda','Galaxy:Triangulum','Galaxy:Large Magellanic Cloud','Galaxy:Small Magellanic Cloud','Galaxy:M51','Galaxy:M104','Galaxy:M87','Sagittarius A*','Cygnus X-1','V404 Cygni','M87*','TON 618'];
// Old local data predates separate, ordered black-hole unlocks. Cloud IDs
// have already been migrated by the database and must not reset on login.
export function migrateSystems(ids=[],legacyLocal=false){
 const owned=new Set(ids);
 return SYSTEM_ORDER.filter((id,index)=>owned.has(id)&&(!legacyLocal||index<12));
}
export function systemLabel(system){return system==='Sol'?'Solar System':system==='Proxima'?'Proxima Centauri':system.replace('Galaxy:','')}
export function systemUnlockQuote(system){
 const index=SYSTEM_ORDER.indexOf(system);if(index<0)return null;
 const blackhole=index>=11,tier=blackhole?9:Math.min(8,Math.round(index*8/10));
 return {system,fp:1000+tier*1000,rc:250+tier*250,previous:index?SYSTEM_ORDER[index-1]:'Sol'};
}
export function systemUnlocked(system,unlocked=[]){if(system==='Sol')return true;const index=SYSTEM_ORDER.indexOf(system);return index>=0&&unlocked.includes(system)&&SYSTEM_ORDER.slice(0,index).every(id=>unlocked.includes(id))}
export function canUnlockSystem(system,unlocked=[]){const quote=systemUnlockQuote(system);return !!quote&&!unlocked.includes(system)&&SYSTEM_ORDER.slice(0,SYSTEM_ORDER.indexOf(system)).every(id=>unlocked.includes(id))}
