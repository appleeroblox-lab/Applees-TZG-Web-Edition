import * as T from './vendor/three.module.js';
import {geometryFromRanges} from './paint-geometry.js';

const bodyRadius=.34,bodyHalfLength=.27;
function attachFaceMesh(mesh,bodyY){
 mesh.position.z=0;
 mesh.updateMatrix();
 const toLocal=mesh.matrix.clone().invert(),point=new T.Vector3();
 const position=mesh.geometry.attributes.position;
 for(let i=0;i<position.count;i++){
  point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrix);
  const cap=Math.max(0,Math.abs(point.y-bodyY)-bodyHalfLength);
  point.z=-Math.sqrt(Math.max(0,bodyRadius**2-point.x**2-cap**2))+.003+point.z*.72;
  point.applyMatrix4(toLocal);
  position.setXYZ(i,point.x,point.y,point.z);
 }
 position.needsUpdate=true;
 mesh.geometry.computeVertexNormals();
 mesh.geometry.computeBoundingSphere();
 mesh.castShadow=false;
}

function makeBodySections(){
 const path=new T.Path();
 path.absarc(0,-bodyHalfLength,bodyRadius,Math.PI*1.5,0);
 const neck=.115;
 path.lineTo(bodyRadius,neck);
 path.absarc(0,bodyHalfLength,bodyRadius,0,Math.PI*.5);
 const indexed=new T.LatheGeometry(path.getPoints(6),14);
 const geometry=indexed.toNonIndexed();
 indexed.dispose();
 const position=geometry.attributes.position,torso=[],head=[];
 for(let i=0;i<position.count;i+=3){
  const center=(position.getY(i)+position.getY(i+1)+position.getY(i+2))/3;
  (center>=neck?head:torso).push({start:i,count:3});
 }
 const parts=[geometryFromRanges(geometry,torso),geometryFromRanges(geometry,head)];
 geometry.dispose();
 return parts;
}

// Local -Z faces forward; leg pivots overlap the body throughout their animation.
export class CapsuleCharacter{
 constructor(){
  this.scratch={delta:new T.Vector3(),up:new T.Vector3(),inverse:new T.Quaternion(),normal:new T.Vector3(0,0,1)};this.group=new T.Group();this.group.name='On-foot capsule character';
  this.torso=new T.Group();this.torso.name='Breathing torso';this.group.add(this.torso);
  const white=new T.MeshStandardMaterial({color:0xf7f4ff,roughness:.42}),black=new T.MeshStandardMaterial({color:0x171321,roughness:.6});
  const [bodyGeometry,headGeometry]=makeBodySections();
  this.body=new T.Mesh(bodyGeometry,white);this.body.position.y=.87;
  this.head=new T.Mesh(headGeometry,white.clone());this.head.position.copy(this.body.position);
  this.torso.add(this.body,this.head);
  this.hands=[];this.feet=[];this.legs=[];this.eyes=[];
  for(const side of [-1,1]){
   const hand=new T.Mesh(new T.SphereGeometry(.115,10,8),white.clone());hand.scale.set(.85,1.2,1);hand.position.set(side*.46,.76,0);this.hands.push(hand);this.torso.add(hand);
   const leg=new T.Group();leg.position.set(side*.17,.39,0);const foot=new T.Mesh(new T.CapsuleGeometry(.13,.16,4,10),white.clone());foot.position.y=-.20;leg.add(foot);this.legs.push(leg);this.feet.push(foot);this.group.add(leg);
   const eye=new T.Mesh(new T.CapsuleGeometry(.039,.075,4,8),black);eye.position.set(side*.12,1.13,-.327);this.eyes.push(eye);this.torso.add(eye);
  }
  this.mouth=new T.Mesh(new T.CapsuleGeometry(.012,.10,3,8),black);this.mouth.rotation.z=Math.PI/2;this.mouth.position.set(0,.98,-.342);this.torso.add(this.mouth);
  this.rightGrip=new T.Object3D();this.rightGrip.name='Right palm grip';this.rightGrip.position.set(0,-.01,-.105);this.hands[1].add(this.rightGrip);
  const pixels=new Uint8Array(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5),i=(y*32+x)*4;pixels[i+3]=Math.round(Math.max(0,1-r)**2*160)}const map=new T.DataTexture(pixels,32,32,T.RGBAFormat);map.needsUpdate=true;this.shadow=new T.Mesh(new T.PlaneGeometry(1.15,.88),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));this.shadow.name='Character contact shadow';this.shadow.renderOrder=1;this.group.add(this.shadow);
  this.group.traverse(o=>{if(o.isMesh){o.castShadow=o!==this.shadow;o.receiveShadow=o!==this.shadow}});
  this.paintParts={leftLeg:this.feet[0],leftHand:this.hands[0],rightLeg:this.feet[1],rightHand:this.hands[1],head:this.head,torso:this.body};
  this.setFace();
 }
 setFace(face='Neutral'){
  if(!['Neutral','Happy','Surprised','Sleepy','Wink','Serious'].includes(face))face='Neutral';
  if(this.face===face)return;this.face=face;
  this.eyes.forEach((eye,i)=>{eye.geometry.dispose();eye.scale.set(1,1,1);eye.rotation.set(0,0,0);eye.position.z=0;
   if(face==='Happy'){eye.geometry=new T.TorusGeometry(.055,.014,6,18,Math.PI);eye.position.y=1.10;}
   else{eye.geometry=new T.CapsuleGeometry(.032,face==='Surprised'?.09:.07,4,10);eye.position.y=1.13;if(face==='Sleepy'||face==='Wink'&&i===1)eye.rotation.z=Math.PI/2;if(face==='Serious')eye.rotation.z=i?-.32:.32;}
   attachFaceMesh(eye,this.body.position.y);
  });
  this.mouth.geometry.dispose();this.mouth.scale.set(1,1,1);this.mouth.rotation.set(0,0,0);this.mouth.position.set(0,.98,-.365);
  if(face==='Happy'||face==='Wink'){this.mouth.geometry=new T.TorusGeometry(.067,.013,6,20,Math.PI);this.mouth.rotation.z=Math.PI;}
  else if(face==='Surprised')this.mouth.geometry=new T.TorusGeometry(.043,.013,6,20);
  else{this.mouth.geometry=new T.CapsuleGeometry(.012,face==='Serious'?.075:.10,3,10);this.mouth.rotation.z=Math.PI/2;}
  attachFaceMesh(this.mouth,this.body.position.y);
 }
 update({feet,rotation,time,walkPhase,moving=false,running=false,swimming=false,vertical=0,grounded=true,holding=false,action=0,tool=null,groundPoint=null,up=new T.Vector3(0,1,0),visible=true}){
  this.group.visible=visible;if(!visible)return;this.group.position.copy(feet);this.group.quaternion.copy(rotation);
  const floor=groundPoint||feet,s=this.scratch,altitude=Math.max(0,s.delta.copy(feet).sub(floor).dot(up));s.inverse.copy(rotation).invert();this.shadow.position.copy(floor).sub(feet).addScaledVector(up,.018).applyQuaternion(s.inverse);const localUp=s.up.copy(up).applyQuaternion(s.inverse);this.shadow.quaternion.setFromUnitVectors(s.normal,localUp);this.shadow.material.opacity=Math.max(0,.65-altitude*.12);this.shadow.scale.setScalar(1+Math.min(altitude,3)*.12);
  const dt=this.lastTime===undefined?1/60:Math.min(.1,Math.max(0,time-this.lastTime));this.lastTime=time;const blend=this.poseReady?1-Math.exp(-dt*16):1;this.poseReady=true;
  const cycle=walkPhase??time*(running?15:10),stride=moving&&grounded?Math.sin(cycle)*(running?.42:.30):0;
  if(this.wasGrounded===false&&grounded)this.landing=.045;this.wasGrounded=grounded;this.landing=(this.landing||0)*Math.exp(-dt*12);
  this.torso.position.y=Math.sin(time*2.5)*.012+(moving&&grounded?Math.abs(Math.sin(cycle))*.018:0)-(this.landing||0);
  this.legs.forEach((leg,i)=>{leg.scale.y=1;const x=grounded?stride*(i?1:-1):vertical>0?-.50+(i?.15:-.15):Math.sin(time*7+i*Math.PI)*.25+.22;leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,x,blend);leg.rotation.z=T.MathUtils.lerp(leg.rotation.z,grounded?0:(i?1:-1)*.10,blend);});
  this.hands.forEach((h,i)=>{const px=h.position.x,py=h.position.y,pz=h.position.z,rx=h.rotation.x,rz=h.rotation.z;h.position.x=i?.46:-.46;h.position.z=holding&&i===1?-.12:-stride*.4*(i?1:-1);h.position.y=.76+(grounded?0:.09);h.rotation.set(0,0,0);if(holding&&i===1){h.position.y+=action*.08;h.position.z-=action*(tool==='saw'?.20:.10);h.rotation.x=-action*(tool==='saw'?.25:1.05)}if(!grounded&&vertical<=0){h.position.y=1.35+Math.sin(time*5+i)*.025;h.position.z=0;h.rotation.x=-.65;h.rotation.z=(i?1:-1)*-.35}h.position.set(T.MathUtils.lerp(px,h.position.x,blend),T.MathUtils.lerp(py,h.position.y,blend),T.MathUtils.lerp(pz,h.position.z,blend));h.rotation.x=T.MathUtils.lerp(rx,h.rotation.x,blend);h.rotation.z=T.MathUtils.lerp(rz,h.rotation.z,blend)});
  this.shadow.visible=!swimming; if(swimming){
   this.group.rotateX(-.78);this.group.position.y+=.28
   this.shadow.visible=false
   this.hands.forEach((h,i)=>{if(!holding||i!==1){const stroke=time*4+i*Math.PI;h.position.set((i?1:-1)*(.5+.16*Math.sin(stroke)),.92+.29*Math.cos(stroke),-.26+.32*Math.sin(stroke))}})
   this.legs.forEach((leg,i)=>leg.rotation.x=.32*Math.sin(time*6+i*Math.PI))
  }
  const blink=time%4.7>4.56?.08:1;this.eyes.forEach(e=>e.scale.y=blink);
 }
 dispose(){const geometries=new Set(),materials=new Set();
  this.group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material)});geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose()});this.group.removeFromParent()}
}
