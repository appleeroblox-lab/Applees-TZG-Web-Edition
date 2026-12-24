// Shared by the relay and WebRTC receivers. Use receive times, never client timestamps.
const foot=new Set(['idle','walk','run','jump','fall']);
const ship=new Set(['idle','fly','boost','warp','land','takeoff']);
const transit=new Set(['warp','land','takeoff']);
export function motionIssue(prev,next,now){
 const {group,pos,q,mode,state}=next;
 if(!(mode==='foot'?foot:mode==='ship'?ship:null)?.has(state)||
    !Array.isArray(q)||q.length!==4||!q.every(Number.isFinite)||Math.abs(Math.hypot(...q)-1)>.04||
    !Array.isArray(pos)||pos.length!==3||!pos.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e13))return 'state';
 if(!prev||prev.group!==group||prev.mode!==mode||transit.has(state)||transit.has(prev.state))return null;
 const elapsed=(now-prev.time)/1000;
 if(elapsed<=0||elapsed>2.5)return null;
 const surface=group.startsWith('body:');
 const walking=mode==='foot';
 const distance=Math.hypot(pos[0]-prev.pos[0],walking?0:pos[1]-prev.pos[1],pos[2]-prev.pos[2]);
 // Leave room for packet bunching, uneven terrain and boosted flight.
 const limit=walking?32:surface?1200:300000;
 if(distance>limit*(elapsed+.45))return distance>limit*2?'teleport':'speed';
 return null;
}
