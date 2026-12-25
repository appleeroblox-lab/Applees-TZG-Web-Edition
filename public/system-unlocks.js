// Stable progression IDs are shared with the server catalogue. Sol is always free.
export const SYSTEM_ORDER=['Proxima','TRAPPIST-1','Beyond','Nebulae','Procedural','Galaxy:Andromeda','Galaxy:Triangulum','Galaxy:Large Magellanic Cloud','Galaxy:Small Magellanic Cloud','Galaxy:M51','Galaxy:M104','Galaxy:M87','Sagittarius A*','Cygnus X-1','V404 Cygni','M87*','TON 618'];
// Local saves and old account snapshots retain access to the objects they owned.
export function migrateSystems(ids=[]){
 const owned=new Set(ids);
 if(owned.delete('Blackholes')){
  for(const name of ['Sagittarius A*','Cygnus X-1','V404 Cygni'])owned.add(name);
 }
 if(owned.has('Galaxy:M87')&&ids.includes('Blackholes'))owned.add('M87*');
 return SYSTEM_ORDER.filter(id=>owned.has(id));
}
export function systemLabel(system){return system==='Sol'?'Solar System':system==='Proxima'?'Proxima Centauri':system.replace('Galaxy:','')}
export function systemUnlockQuote(system){
 const index=SYSTEM_ORDER.indexOf(system);if(index<0)return null;
 const blackhole=index>=11,tier=blackhole?9:Math.min(8,Math.round(index*8/10));
 return {system,fp:1000+tier*1000,rc:250+tier*250,previous:index?SYSTEM_ORDER[index-1]:'Sol'};
}
export function systemUnlocked(system,unlocked=[]){if(system==='Sol')return true;const index=SYSTEM_ORDER.indexOf(system);return index>=0&&unlocked.includes(system)&&SYSTEM_ORDER.slice(0,index).every((id,i)=>unlocked.includes(id)||(i===11&&index>=12&&index<=14))}
export function canUnlockSystem(system,unlocked=[]){const quote=systemUnlockQuote(system);return !!quote&&!unlocked.includes(system)&&SYSTEM_ORDER.slice(0,SYSTEM_ORDER.indexOf(system)).every(id=>unlocked.includes(id))}
