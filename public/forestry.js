import {worldLabelBlocked} from './world-label-depth.js?v=182';
import * as T from './vendor/three.module.js';
import {TREE_REACH,TREE_HP} from './tree-data.js?v=170';
export class Forestry{
 constructor(economy,surface,crew,stream){Object.assign(this,{economy,surface,crew,stream});this.ray=new T.Raycaster();this.label=document.createElement('button');this.label.className='mineralBillboard treeBillboard';this.label.setAttribute('aria-label','Cut tree');this.label.innerHTML='<b>Tree</b><span class="nodeBar"><i></i></span><small></small>';this.label.hidden=true;document.body.append(this.label);this.label.onclick=e=>{e.stopPropagation();this.onCut?.(this.focus)};this.focus=null
  this.point=new T.Vector3()
  this.anchor=new T.Vector3()
  this.toward=new T.Vector3()
  this.box=new T.Box3()
  this.pointer=new T.Vector2()
  this.bar=this.label.querySelector('i')
  this.caption=this.label.querySelector('small')
 }
 // Use the positions already built by the streamer. The economy still
 // validates a tree from its ID when a cut is actually requested.
 distanceSq(p,eye){
  const dx=p.x-eye.x,dz=p.z-eye.z,dy=p.y+1.7-eye.y
  return dx*dx+dy*dy+dz*dz
 }
 pick(camera,x=0,y=0){
  if(!this.crew.onFoot||!this.surface.active)return
  this.ray.setFromCamera(this.pointer.set(x,y),camera)
  const ray=this.ray.ray,eye=this.crew.eye()
  let best=Infinity,id
  for(const p of this.stream.trees){
   if(this.distanceSq(p,eye)>TREE_REACH*TREE_REACH||this.economy.depleted.has(p.id))continue
   this.box.min.set(p.x-2,p.y,p.z-2)
   this.box.max.set(p.x+2,p.y+8,p.z+2)
   if(!ray.intersectBox(this.box,this.point))continue
   const distance=this.point.distanceToSquared(ray.origin)
   if(distance<best){best=distance;id=p.id}
  }
  return id
 }
 hide(){
  if(this.focus!==null)this.label.hidden=true
  this.focus=null
 }
 update(camera){
  if(!this.crew.onFoot||!this.surface.active)return this.hide()
  const eye=this.crew.eye()
  let best=Infinity,node
  for(const p of this.stream.trees){
   const d=this.distanceSq(p,eye)
   if(d>64||d>=best||this.economy.depleted.has(p.id))continue
   const screen=this.point.set(p.x,p.y+1.7,p.z).applyMatrix4(camera.matrixWorldInverse)
   if(screen.z>=0)continue
   screen.applyMatrix4(camera.projectionMatrix)
   if(Math.abs(screen.x)>.9||Math.abs(screen.y)>.9)continue
   best=d
   node=p
  }
  if(!node)return this.hide()
  const anchor=this.anchor.set(node.x,node.y+2.9,node.z)
  this.toward.subVectors(camera.position,anchor).y=0
  anchor.addScaledVector(this.toward.normalize(),.6)
  if(worldLabelBlocked(camera,anchor))return this.hide()
  this.focus=node.id
  const p=anchor.project(camera),hp=this.economy.damage.get(node.id)??TREE_HP
  if(this.label.hidden)this.label.hidden=false
  this.label.style.left=(p.x*.5+.5)*innerWidth+'px'
  this.label.style.top=(-p.y*.5+.5)*innerHeight+'px'
  this.label.classList.toggle('inReach',best<=TREE_REACH*TREE_REACH)
  const caption=hp+' / '+TREE_HP+' HP · '+Math.round(Math.sqrt(best))+' m'
  if(this.caption.textContent!==caption){
   this.caption.textContent=caption
   this.bar.style.width=hp/TREE_HP*100+'%'
  }
 }
}
