import {atmosphereSpeedCap,atmosphereAltitude} from './atmospheric-flight.js?v=168';
import * as T from './vendor/three.module.js';
export const C_UNITS=299792.458/100,DEFAULT_MAX_C=50,BOOST_MAX_C=DEFAULT_MAX_C,BOOST_MULTIPLIER=1.5;
export const SURFACE_MIN_SPEED=5;
export function minimumSpeed(f,surface=false){return surface&&['flying','gas','ascent'].includes(f.surface?.phase)?SURFACE_MIN_SPEED:0}
// Generated from multiplayer/stellar-data.mjs using thermal.mjs zones.
// Each row is center x/y/z, collision radius and outer heat radius.
const zones={"Sol":[[-1495978.707,0,0,12534.119999999999,521049.38364809996]],
"Proxima":[[0,0,0,198,39116.364861781316]],
"TRAPPIST-1":[[0,0,0,1512,14400]],
"Beyond":[[270000,0,-135000,180,7467.616394290146],[540000,0,-270000,180,7467.616394290146],[810000,0,-405000,180,7467.616394290146],[1080000,0,-540000,180,7467.616394290146],[1350000,0,-675000,180,7467.616394290146],[1620000,0,-810000,180,7467.616394290146],[1890000,0,-945000,180,7467.616394290146],[3500000,0,0,216,8961.139673148176],[-2706135.7758765044,952642.995557879,2479058.1200369764,81,3360.4273774305657],[335690.0735647801,-324401.79821165156,-3825298.9653764414,378,15681.994428009306],[2439870.6666851887,-970950.2981881865,3182315.3724684757,459,19042.421805439873],[-4116111.7742854957,693504.4975201603,-728027.3769497325,540,22402.849182870435],[3670297.8286354993,852570.3759912368,-2334826.2995592495,216,8961.139673148176],[-1173326.8707182491,-1057660.4482735,4365054.874162583,297,12321.56705057874],[-2161748.0432777232,-588610.2649515818,-4162084.26120675,378,15681.994428009306],[4565144.574606903,1361044.0963761667,1667049.7931787043,459,19042.421805439873],[-4649402.3581166295,190980.0423755697,1919363.882211898,540,22402.849182870435],[2203847.05875118,-1549243.6902504177,-4709889.398025582,216,8961.139673148176],[1607336.3865538014,307297.013797019,5123804.225422764,297,12321.56705057874],[-4793377.756838426,1577194.798084215,-2777612.226399974,378,15681.994428009306],[5576767.185073219,-854687.4416418673,-1226282.0896883912,459,19042.421805439873],[-3381543.540593415,-1416404.3222816405,4810359.995163662,540,22402.849182870435],[-777780.3399153252,1386476.0199740937,-5999796.475118235,216,8961.139673148176]],
"Procedural":[[-1548470.062490643,0,1418534.6190947276,396,27000.17859292034],[227290.1539761532,0,-2590046.174473632,522,27000.004301608733],[1886184.3059162307,0,2460144.0535292453,270,27000.12371372017],[-3544976.6477099964,0,-627009.2241672337,396,27000.198618994542],[3459361.171817367,0,-2200640.8800443504,522,27000.0168637674],[-1194093.7179875986,0,4442312.482554841,270,27000.093232219402]],
"Galaxy:Andromeda":[[0,0,0,306,58500]],
"Galaxy:Triangulum":[[0,0,0,306,58500]],
"Galaxy:Large Magellanic Cloud":[[0,0,0,306,58500]],
"Galaxy:Small Magellanic Cloud":[[0,0,0,306,58500]],
"Galaxy:M87":[[0,0,0,306,58500]],
"Galaxy:M51":[[0,0,0,306,58500]],
"Galaxy:M104":[[0,0,0,306,58500]],
"Proto Solar System":[[-1495978.707,0,0,12534.119999999999,521049.38364809996]]};
// One space unit is 100 km. Ease over one second of maximum cruise
// distance, measured from the same horizon used for collision detection.
export const HORIZON_SPEED=40000/100;
export const BRAKING_DISTANCE=DEFAULT_MAX_C*C_UNITS;
export function blackHoleLimit(f){
 let cap=BRAKING_DISTANCE;
 for(const hole of f.holeLimits){
  if(hole.body.system!==f.system)continue;
  const clearance=f.pos.distanceTo(hole.body.pos)-hole.radius;
  const t=T.MathUtils.clamp(clearance/BRAKING_DISTANCE,0,1);
  cap=Math.min(cap,HORIZON_SPEED+(BRAKING_DISTANCE-HORIZON_SPEED)*t*t*(3-2*t));
 }
 return cap;
}
export function spaceCapC(f){
 let cap=Math.min(f.maxSpeedC||DEFAULT_MAX_C,DEFAULT_MAX_C);
 if(f.holeLimits?.length&&f.pos)cap=Math.min(cap,blackHoleLimit(f)/C_UNITS);
 const stars=zones[f.system];
 if(!stars||!f.pos)return cap;
 for(const [x,y,z,radius,outer] of stars){
  const d=Math.hypot(f.pos.x-x,f.pos.y-y,f.pos.z-z);
  const local=d<=outer+1e-7?Math.min(5,1+4*Math.max(0,(d-radius)/(outer-radius))):10*d/outer;
  cap=Math.min(cap,local);
 }
 return cap;
}
export function speedLimit(f,surface=false,boost=false){return surface?atmosphereSpeedCap(f.surface?.body,atmosphereAltitude(f.surface)):C_UNITS*spaceCapC(f)}
// Release coasts; airborne body flight retains at least 5 m/s.
export function setSpeedCommand(f,value,surface=false){f.cruiseSpeed=T.MathUtils.clamp(value,minimumSpeed(f,surface),speedLimit(f,surface,!!f.boostWindow));return f.cruiseSpeed}
export function holdVelocity(f,dt,input,forward,surface=false,velocity=f.vel){const command=T.MathUtils.clamp((input.z||0)+(f.throttle||0),-1,1),boost=!surface&&!!input.boost&&command>0,cap=speedLimit(f,surface,boost||!!f.boostWindow);const min=minimumSpeed(f,surface);let speed=Math.max(min,f.cruiseSpeed||0);if(boost&&!f.boostHeld)speed*=BOOST_MULTIPLIER;f.boostHeld=boost;const rate=surface?45:Math.max(30,speed*.75);speed=T.MathUtils.clamp(speed+command*rate*dt*(boost?BOOST_MULTIPLIER:1),min,cap);f.cruiseSpeed=speed;if(input.brake&&!surface){f.cruiseSpeed=0;f.boostHeld=false;f.throttle=0;velocity.set(0,0,0);return}const desired=forward.clone().multiplyScalar(speed);if(surface){desired.y+=(input.y||0)*120;desired.add(new T.Vector3((input.x||0)*18,0,0).applyQuaternion(f.q))}else desired.add(new T.Vector3((input.x||0)*4,(input.y||0)*4,0).applyQuaternion(f.q));if(desired.length()<min)desired.copy(forward).multiplyScalar(min);velocity.copy(desired);if(velocity.length()>cap)velocity.setLength(cap)}
