import {inOpening,openLength,caveRoof,distanceAt,floorAt,outside,caveStep} from './cave-layout.js';
import {shipBlocksCrew} from './ship-hull-collision.js?v=170';
import {blockBounds} from './door-rules.js';
import * as T from './vendor/three.module.js';
import {V} from './flight.js?v=170';
import {surfaceHeight,surfaceGravity} from './surface.js?v=170';
import {padHeightAt,isSolidBlock,CRAFT_LAYOUT} from './surface-layout.js';
export function jumpSpeed(body){return 5.6*Math.max(.65,Math.min(1.1,(surfaceGravity(body)/9.81)**.18))}
import {TRADER} from './economy.js?v=170';
export class Crew {
 constructor(surface){this.surface=surface;surface.crew=this;this.pos=V();this.previousPos=V();this.eyeHeight=1.68;this.reset()}
 reset(){this.inCave=false;this.swimming=false;this.onFoot=false;this.yaw=0;this.pitch=-.12;this.facingYaw=0;this.shiftLocked=false;this.velocityY=0;this.walkTime=0;this.stridePhase=0;this.lastStride=0;this.moving=false;this.jumpHeld=false;this.climbing=false}
 get distance(){return this.pos.distanceTo(this.surface.pos)}
 get canBoard(){return this.onFoot&&this.surface.onGround&&this.distance<8}
 ground(x=this.pos.x,z=this.pos.z){const lift=this.lift?.floor(x,z);if(lift!=null)return lift;if(this.inCave&&distanceAt(z)>=openLength||this.surface.body?.solid&&inOpening(x,z))return floorAt(distanceAt(z),this.surface.body);if(this.surface.collisions)return this.surface.collisions.floorAt(x,z,this.pos.y+.65);let y=surfaceHeight(x,z)+padHeightAt(x,z);for(const p of this.surface.building?.economy.placements||[])if(p.type==='door'){const b=blockBounds(p);if(p.body===this.surface.body?.id&&x>b.min.x-.25&&x<b.max.x+.25&&z>b.min.z-.25&&z<b.max.z+.25&&this.pos.y>=b.max.y-.02)y=Math.max(y,b.max.y)}else if(p.type!=='torch'&&p.body===this.surface.body?.id&&Math.abs(x-p.x)<.75&&Math.abs(z-p.z)<(p.type==='ladder'?.4:.75)&&this.pos.y>=p.y+.48)y=Math.max(y,p.y+.5);return y}
 leave(){const s=this.surface;if(!s.active||s.phase!=='parked'||!s.onGround)return false;this.inCave=false;this.onFoot=true;this.pos.copy(s.pos).add(V(6,0,1));
 if(s.drift&&Math.hypot(s.pos.x,s.pos.z)<1){
  const [x,z]=s.drift.earth?[-14,-33]:[-26,-12]
  if(!this.blocked(x,z))this.pos.set(x,0,z)
 }this.pos.y=this.ground();this.yaw=Math.atan2(this.pos.x-s.pos.x,this.pos.z-s.pos.z);this.pitch=-.04;this.facingYaw=this.yaw;this.previousPos.copy(this.pos);this.velocityY=0;return true}
 board(){if(!this.canBoard)return false;this.reset();return true}
 look(dx,dy){this.yaw-=dx;this.pitch=T.MathUtils.clamp(this.pitch-dy,-1.35,1.35)}
 quaternion(out=new T.Quaternion()){return out.setFromEuler(new T.Euler(this.pitch,this.yaw,0,'YXZ'))}
 blocked(x,z){const s=this.surface;
  const lift=this.lift?.blocked(x,z);if(lift!=null)return lift;
  if(this.inCave){
   const t=distanceAt(z);
   if(t<openLength){
    // Walk back up the slope or jump onto the rim near ground level.
    if(!inOpening(x,z)&&this.pos.y<-.25)return true;
    return !!s.collisions?.blockedCrew(x,z,this.pos.y);
   }
   if(distanceAt(this.pos.z)<openLength&&this.pos.y>floorAt(t,s.body)+3)return true;
   return outside(x,z)||!!s.collisions?.blockedCrew(x,z,this.pos.y);
  }
  if(s.collisions)return s.collisions.blockedCrew(x,z,this.pos.y);if(s.body?.solid&&Math.hypot(x-12,z)<1.15&&this.pos.y<2.4)return true;for(const p of s.building?.economy.placements||[])if(isSolidBlock(p)&&p.body===s.body?.id){const b=blockBounds(p);if(x>b.min.x-.25&&x<b.max.x+.25&&z>b.min.z-.25&&z<b.max.z+.25&&this.pos.y<b.max.y-.02&&this.pos.y+1.7>b.min.y)return true};if(s.body?.name==='Earth'&&Math.abs(x-CRAFT_LAYOUT.x)<CRAFT_LAYOUT.halfX+.3&&Math.abs(z-CRAFT_LAYOUT.z)<CRAFT_LAYOUT.halfZ+.3)return true;for(const m of s.prospecting?.meshes||[]){if(m.visible&&Math.hypot(x-m.position.x,z-m.position.z)<m.userData.node.radius+.22&&this.pos.y<m.position.y+m.userData.node.radius)return true}if(s.body?.name==='Earth'&&Math.abs(x-TRADER.x)<6.25&&Math.abs(z-TRADER.z)<4.25)return true;if(shipBlocksCrew(s,x,z,this.pos.y))return true;if(s.body.name!=='Earth')return false;if(Math.abs(x+32)<3.5&&Math.abs(z+15)<3.5)return true;for(let i=0;i<5;i++)if(Math.abs(x-(80+i*35))<13&&Math.abs(z-25)<20.5)return true;return false}
 ladder(){return (this.surface.building?.economy.placements||[]).filter(p=>p.body===this.surface.body?.id&&p.type==='ladder'&&Math.abs(this.pos.x-p.x)<.8&&Math.abs(this.pos.z-p.z)<.8&&this.pos.y>=p.y-.65&&this.pos.y<=p.y+.6).sort((a,b)=>b.y-a.y)[0]}
 renderStride(alpha){return this.stridePhase-this.lastStride*(1-T.MathUtils.clamp(alpha,0,1))}
 renderPosition(alpha=1,out=V()){if(this.previousPos.distanceToSquared(this.pos)>4)return out.copy(this.pos);return out.copy(this.previousPos).lerp(this.pos,T.MathUtils.clamp(alpha,0,1))}
 step(dt,input={}){if(!this.onFoot)return;this.previousPos.copy(this.pos);this.look(-(input.yaw||0)*dt*1.4,-(input.pitch||0)*dt*1.4);const riding=this.lift?.riding;const ladder=riding?null:this.ladder(),climbInput=(input.y||0)|| (input.z||0);if(!ladder||Math.abs(input.x||0)>.35)this.climbing=false;else if(Math.abs(climbInput)>.1)this.climbing=true;const atTop=ladder&&climbInput>0&&this.pos.y>=ladder.y+.49;if(atTop)this.climbing=false;const climbing=!!ladder&&this.climbing;const motion=V(input.x||0,0,climbing?0:-(input.z||0));if(motion.length()>1)motion.normalize();motion.applyAxisAngle(V(0,1,0),this.yaw).multiplyScalar((input.boost?8:4)*dt);this.moving=motion.lengthSq()>1e-8;const facing=this.shiftLocked?this.yaw:this.moving?Math.atan2(-motion.x,-motion.z):this.facingYaw;this.facingYaw+=Math.atan2(Math.sin(facing-this.facingYaw),Math.cos(facing-this.facingYaw))*(1-Math.exp(-dt*14));let floor=this.ground();for(const axis of ['x','z']){const next=T.MathUtils.clamp(this.pos[axis]+motion[axis],-1e9,1e9),x=axis==='x'?next:this.pos.x,z=axis==='z'?next:this.pos.z;if(next===this.pos[axis]||this.blocked(x,z))continue;const nextFloor=this.ground(x,z);if(nextFloor>this.pos.y+.65)continue;this.pos[axis]=next;floor=nextFloor}if(!this.lift?.underground())caveStep(this);const travelled=Math.hypot(this.pos.x-this.previousPos.x,this.pos.z-this.previousPos.z);this.moving=travelled>1e-4;this.lastStride=travelled*(input.boost?1.875:2.5);this.stridePhase+=this.lastStride;if(riding){this.pos.y=floor;this.velocityY=0;this.jumpHeld=true;if(this.moving)this.walkTime+=dt;return}const jump=(input.y||0)>.5;if(jump&&!this.jumpHeld&&this.pos.y<=floor+.03)this.velocityY=jumpSpeed(this.surface.body);this.jumpHeld=jump;this.swimming=!this.inCave&&!!this.surface.drift?.wet&&!climbing&&floor< -2.9&&this.pos.y< -2.72;
 if(this.swimming){
  const target=input.y<-.2?-3.2:input.y>.2?3.8:Math.max(-1.5,Math.min(1.45,(-3.22-this.pos.y)*4))
  this.velocityY+=(target-this.velocityY)*(1-Math.exp(-dt*9))
  if(this.pos.y>=-2.96)this.velocityY=Math.min(0,this.velocityY)
 }else if(climbing){const amount=T.MathUtils.clamp(climbInput,-1,1);this.velocityY=amount*2.4;const nx=T.MathUtils.lerp(this.pos.x,ladder.x,Math.min(1,dt*6)),nz=T.MathUtils.lerp(this.pos.z,ladder.z,Math.min(1,dt*6));if(!this.blocked(nx,nz)){this.pos.x=nx;this.pos.z=nz;floor=this.ground()}if(amount>0&&this.pos.y+this.velocityY*dt>ladder.y+.5)this.velocityY=Math.max(0,(ladder.y+.5-this.pos.y)/dt)}else this.velocityY-=surfaceGravity(this.surface.body)*dt;const previousY=this.pos.y;this.pos.y+=this.velocityY*dt;if(this.surface.collisions&&this.velocityY>0){const ceiling=this.surface.collisions.ceiling(this.pos.x,this.pos.z,previousY,this.pos.y);if(ceiling<this.pos.y){this.pos.y=ceiling;this.velocityY=0}}else if(this.velocityY>0){for(const p of this.surface.building?.economy.placements||[]){const box=blockBounds(p),underside=box.min.y;if(isSolidBlock(p)&&p.body===this.surface.body?.id&&this.pos.x>box.min.x-.25&&this.pos.x<box.max.x+.25&&this.pos.z>box.min.z-.25&&this.pos.z<box.max.z+.25&&previousY+1.7<=underside+.02&&this.pos.y+1.7>=underside){this.pos.y=underside-1.7;this.velocityY=0;break}}}if(this.pos.y<floor){this.pos.y=floor;this.velocityY=0}if(this.inCave){
   const top=this.lift?.underground()?floor+1.1:distanceAt(this.pos.z)<openLength?Infinity:floor+caveRoof(this.pos.x,distanceAt(this.pos.z))-2.35;
   if(this.pos.y>top){this.pos.y=top;this.velocityY=0}
   if(previousY-floor<.16&&this.velocityY<=0&&previousY<=this.ground(this.previousPos.x,this.previousPos.z)+.04){
    this.pos.y=floor;this.velocityY=0;
   }
  }
  if(this.moving)this.walkTime+=dt;}
 eye(out=V()){return out.copy(this.pos).add(V(0,this.eyeHeight+(this.moving?Math.sin(this.walkTime*10)*.025:0),0))}
}
