import {showResource,releaseResource} from './resource-models.js';
import {worldLabelBlocked} from './world-label-depth.js?v=182';
import * as T from './vendor/three.module.js';
import {loadBlenderModel} from './models.js?v=169';
import {focusedMineral} from './hud-policy.js';
export function heldResourcePose(camera){return {position:new T.Vector3(.42,-.34,-.9).applyQuaternion(camera.quaternion).add(camera.position),quaternion:camera.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.06,.3,-.1)))}}
import {V} from './flight.js?v=170';
import {TRADER,ground,REACH} from './economy.js?v=170';
export function nearbyMineral(nodes,eye,preferred){const nearby=nodes.filter(n=>n.hp>0&&eye.distanceTo(n.pos)<=REACH);return (nearby.find(n=>n.id===preferred)||nearby.sort((a,b)=>eye.distanceTo(a.pos)-eye.distanceTo(b.pos))[0])?.id}
export function pickaxePose(swing){return {position:V(.4-swing*.16,-.4-swing*.08,-.9-swing*.1),quaternion:new T.Quaternion().setFromEuler(new T.Euler(.2-swing*1.35,0,-.25+swing*.65))}}
export class Prospecting{
 constructor(economy,surface,crew,view){Object.assign(this,{economy,surface,crew,view});this.group=new T.Group();view.scene.add(this.group);this.key='';this.nodes=[];this.layer=document.createElement('div');this.layer.id='mineralLabels';this.layer.hidden=true;this.group.visible=false;document.body.append(this.layer);this.labels=new Map();surface.prospecting=this;this.ray=new T.Raycaster();this.meshes=[];this.pickaxe=null;this.selectedMesh=null;this.trader=null;}
 clear(){for(const mesh of this.meshes)releaseResource(mesh.children[0]);this.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.group.clear();this.layer.replaceChildren();this.labels.clear();this.activeLabel=null;this.nodes=[];this.meshes=[];this.tradeLabel=null;this.trader=null;}
 sync(){const b=this.surface.body,key=b?b.id+':'+!!this.surface.drift+':'+this.economy.cycle:'';if(key===this.key)return;this.key=key;this.clear();if(!b)return;this.nodes=this.economy.nodes(b);for(const n of this.nodes){const mesh=new T.Mesh(new T.IcosahedronGeometry(n.radius,0),new T.MeshStandardMaterial({color:n.color,roughness:.7,metalness:.25,emissive:n.color,emissiveIntensity:.06}));mesh.scale.set(1,.9,.85);mesh.position.copy(n.pos);mesh.rotation.set(.2,n.pos.x,.1);mesh.name='Mineral';mesh.userData.className='Mineral';mesh.userData.node=n;mesh.visible=false;mesh.material.visible=false;const art=new T.Group();art.scale.setScalar(n.radius*1.9);mesh.add(art);this.group.add(mesh);this.meshes.push(mesh);const label=document.createElement('button');label.className='mineralBillboard';label.hidden=true;label.setAttribute('aria-label','Mine '+n.name);label.onclick=e=>{e.stopPropagation();this.onMine?.(n.id)};const name=document.createElement('b'),bar=document.createElement('span'),fill=document.createElement('i'),health=document.createElement('small');name.textContent=n.name;bar.className='nodeBar';bar.append(fill);label.append(name,bar,health);this.layer.append(label);this.labels.set(n.id,{label,fill,health,name})}if(b.name==='Earth'){if(!this.surface.drift){this.trader=makeTrader();this.trader.position.copy(TRADER);this.group.add(this.trader)}const button=document.createElement('button');button.className='traderBillboard proximityPrompt';button.hidden=true;button.innerHTML='<kbd>E</kbd><span><small>Earth Trade</small><b>Sell minerals</b></span>';button.onclick=()=>this.onTrade?.();this.layer.append(button);this.tradeLabel=button}else{this.trader=null;this.tradeLabel=null}}
 pick(camera,x=0,y=0,directOnly=false){this.sync();this.ray.setFromCamera(new T.Vector2(x,y),camera);const hit=this.ray.intersectObjects(this.meshes.filter(m=>m.visible),false)[0];if(directOnly)return hit?.object.userData.node.id;return nearbyMineral(this.economy.nodes(this.surface.body),this.crew.eye(),hit?.object.userData.node.id)}
 update(camera,time){this.sync();this.group.visible=this.surface.active&&!this.crew.lift?.riding;if(!this.group.visible){this.layer.hidden=true;return}if(this.layer.hidden===this.crew.onFoot)this.layer.hidden=!this.crew.onFoot;const eye=this.crew.eye(),inverse=camera.quaternion.clone().invert()
 // Positions only change on a body, terrain or resource-cycle rebuild.
 const chamber=this.crew.lift?.underground();
 const candidates=[]
 const low=this.view.quality==='Low'||globalThis.navigator?.deviceMemory<=4||globalThis.navigator?.hardwareConcurrency<=4
 const sight=low?32:63

 for(const mesh of this.meshes){
  const n=mesh.userData.node
  // Avoid visiting the resource cache or looking up damage for distant ore.
  const limit=sight+(low&&mesh.visible?5:0)
  if(!this.crew.inCave||eye.distanceToSquared(n.pos)>=limit*limit){
   if(mesh.visible){mesh.visible=false;releaseResource(mesh.children[0])}
   continue
  }
  if(this.economy.depleted&&this.economy.damage)n.hp=this.economy.depleted.has(n.id)?0:this.economy.damage.get(n.id)??n.maxHp
  mesh.visible=!!this.crew.inCave&&n.hp>0&&(n.level?Math.abs(n.level+eye.y)<18:!chamber||Math.abs(n.pos.y-eye.y)<10)
  const art=mesh.children[0]
  if(mesh.visible){
   showResource(art,n.type)
   // Underground there is no environment map for polished metal to reflect.
   const model=art.children[0]
   if(model&&!model.userData.caveFinish){
    for(const part of model.children){
     const mat=part.material
     mat.metalness=Math.min(mat.metalness,.48)
     if(mat.emissive.getHex()===0){mat.emissive.set(0xffffff);mat.emissiveIntensity=.16}
    }
    model.userData.caveFinish=true
   }
  }
  else releaseResource(art)
  if(!mesh.visible||!this.crew.onFoot)continue
  const distance=eye.distanceTo(n.pos)
  if(distance>18)continue
  const anchor=n.pos.clone()
  anchor.y+=n.radius+.6
  const screen=anchor.clone().applyMatrix4(camera.matrixWorldInverse)
  const z=screen.z
  if(z>=0)continue
  screen.applyMatrix4(camera.projectionMatrix)
  candidates.push({id:n.id,hp:n.hp,distance,x:screen.x,y:screen.y,z,mesh,anchor})
 }
 const focused=focusedMineral(candidates)
 const selected=candidates.find(item=>item.id===focused)
 const active=selected&&!worldLabelBlocked(camera,selected.anchor,selected.mesh)?focused:null
 if(this.activeLabel!==active){
  const previous=this.labels.get(this.activeLabel)
  if(previous)previous.label.hidden=true
  this.activeLabel=active
 }
 if(active){
  const {mesh,distance}=selected,n=mesh.userData.node,p=selected,ui=this.labels.get(active)
  if(ui.label.hidden)ui.label.hidden=false
  ui.label.style.left=(p.x*.5+.5)*innerWidth+'px';ui.label.style.top=(-p.y*.5+.5)*innerHeight+'px';ui.label.classList.toggle('inReach',distance<=REACH);ui.fill.style.width=n.hp/n.maxHp*100+'%';const health=n.hp+' / '+n.maxHp+' HP · '+Math.max(0,Math.round(distance))+' m';if(ui.health.textContent!==health)ui.health.textContent=health}if(this.tradeLabel){const p=TRADER.clone().add(V(0,2.3,4.9)),z=p.clone().sub(camera.position).applyQuaternion(inverse).z;p.project(camera);this.tradeLabel.hidden=!this.crew.onFoot||z>=0||!this.economy.canSell(this.surface,this.crew)||Math.abs(p.x)>.95||Math.abs(p.y)>.9||worldLabelBlocked(camera,TRADER.clone().add(V(0,2.3,4.9)));this.tradeLabel.style.left=(p.x*.5+.5)*innerWidth+'px';this.tradeLabel.style.top=(-p.y*.5+.5)*innerHeight+'px'}
 if(!this.pickaxe){this.pickaxe=makePickaxe();this.pickaxe.scale.setScalar(.45);this.view.scene.add(this.pickaxe);this.heldRock=new T.Mesh(new T.DodecahedronGeometry(.13,0),new T.MeshStandardMaterial({color:0xc5dbe8,roughness:.7}));this.heldRock.material.visible=false;const heldArt=new T.Group();heldArt.scale.setScalar(.3);this.heldRock.add(heldArt);this.heldArt=heldArt;this.view.scene.add(this.heldRock)}const equipped=this.economy.toolKind==='pickaxe';this.pickaxe.visible=this.crew.onFoot&&equipped;if(equipped&&this.economy.held){const tint=this.economy.definition(this.economy.held.type).color;this.pickaxe.traverse(o=>{if(o.isMesh&&/head|socket/i.test(o.name))o.material.color.set(tint)})}else if(equipped){this.pickaxe.traverse(o=>{if(o.isMesh&&/head|socket/i.test(o.name))o.material.color.set('#97a6b1')})}this.heldRock.visible=this.crew.onFoot&&!!this.economy.held&&!this.economy.toolKind&&!['tree-log','snow-ball'].includes(this.economy.held.type);const swing=this.economy.swing>0?Math.sin((1-this.economy.swing/.36)*Math.PI):0;const pose=pickaxePose(swing);this.pickaxe.position.copy(pose.position.applyQuaternion(camera.quaternion)).add(camera.position);this.pickaxe.quaternion.copy(camera.quaternion).multiply(pose.quaternion);if(!this.heldRock.visible)releaseResource(this.heldArt);else{showResource(this.heldArt,this.economy.held.type);const pose=heldResourcePose(camera);this.heldRock.position.copy(pose.position);this.heldRock.quaternion.copy(pose.quaternion)} }
}
export function makePickaxe(onModel){const g=new T.Group();const handle=new T.Mesh(new T.CylinderGeometry(.025,.03,.8,8),new T.MeshStandardMaterial({color:0x8f6945}));g.add(handle);loadBlenderModel(g,'pickaxe').then(()=>onModel?.(g));return g}
function makeTrader(){const g=new T.Group();loadBlenderModel(g,'trading-hall');return g}
