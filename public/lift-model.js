import * as T from './vendor/three.module.js';
import {X,Z,stages} from './lift-motion.js';

// Read the Blender asset's packed GLB primitives without a second Three build.
export async function decodeLift(buffer,image=blob=>createImageBitmap(blob,{colorSpaceConversion:'none'})){
 const size=new DataView(buffer).getUint32(12,true);
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
 const offset=v=>28+size+(v.byteOffset||0);
 const images=await Promise.all(g.images.map(i=>{
  const v=g.bufferViews[i.bufferView];
  return image(new Blob([new Uint8Array(buffer,offset(v),v.byteLength)],{type:i.mimeType}));
 }));
 const maps=g.textures.map(t=>{
  const map=new T.Texture(images[t.source]);
  map.flipY=false;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
 });
 const materials=g.materials.map(m=>{
  const a=m.pbrMetallicRoughness;
  const map=maps[a.baseColorTexture?.index];
  if(map)map.colorSpace=T.SRGBColorSpace;
  const surface=new T.MeshStandardMaterial({name:m.name,color:new T.Color().fromArray(a.baseColorFactor||[1,1,1]),
   metalness:a.metallicFactor*.44,roughness:a.roughnessFactor,map:map||null,normalMap:maps[m.normalTexture?.index]||null,
   emissive:new T.Color().fromArray(m.emissiveFactor||[0,0,0]),
   emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength||1,side:T.DoubleSide});
  // The planetary renderer has no reflection probe. Keep painted steel
  // and the safety bands legible in shadow using their baked vertex tint.
  if(m.name.startsWith('Painted steel'))surface.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.42;');
  };
  return surface;
 });
 function attr(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],count={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
  const ArrayType={5123:Uint16Array,5126:Float32Array}[a.componentType];
  return new T.BufferAttribute(new ArrayType(buffer,offset(v)+(a.byteOffset||0),a.count*count),count,!!a.normalized);
 }
 const meshes=g.meshes.map(mesh=>mesh.primitives.map(p=>{
  const geo=new T.BufferGeometry();
  for(const [id,key] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'color',TEXCOORD_0:'uv'}))
   if(p.attributes[id]!=null)geo.setAttribute(key,attr(p.attributes[id]));
  geo.setIndex(attr(p.indices));
  const mat=materials[p.material];mat.vertexColors=!!geo.attributes.color;
  return new T.Mesh(geo,mat);
 }));
 function node(i){
  const n=g.nodes[i],o=new T.Group();o.name=n.name;
  if(n.translation)o.position.fromArray(n.translation);
  if(n.mesh!=null)for(const m of meshes[n.mesh])o.add(m.clone());
  for(const j of n.children||[])o.add(node(j));
  return o;
 }
 return node(g.scenes[g.scene].nodes[0]);
}
export async function loadLift(){
 const res=await fetch(new URL('./models/TZG-Mining-Elevator.glb',import.meta.url));
 if(!res.ok)throw Error('Elevator model unavailable');
 return decodeLift(await res.arrayBuffer());
}
export function assemble(template,limit){
 const root=template.clone(),[base,shaft,copy,car,lines,head,drum,sign]=root.children;
 root.position.set(X,-.35,Z);
 base.position.y=-limit;
 shaft.removeFromParent();copy.removeFromParent();
 // Reuse one pair of rail segments at the current landing. The solid
 // shaft walls remain behind the car during the enclosed ride.
 const batches=[];
 const matrix=new T.Matrix4();
 shaft.traverse(o=>{
  if(!o.isMesh)return;
  const rails=new T.InstancedMesh(o.geometry,o.material,2);
  for(let i=0;i<2;i++)rails.setMatrixAt(i,matrix.makeTranslation(0,2.5*i,0));
  rails.userData.labelNonSolid=true;
  batches.push(rails);root.add(rails);
 });
 const trim=[];
 const box=new T.BoxGeometry(),steel=new T.MeshStandardMaterial({color:0x364357,metalness:.48,roughness:.6});
 function beam(x,y,z,w,h,l){
  const m=new T.Mesh(box,steel);m.position.set(x,y,z);m.scale.set(w,h,l);root.add(m);trim.push({m,y,h});return m;
 }
 beam(0,.35-limit/2,-2.16,5.6,limit,.15);
 for(const s of [-1,1])beam(s*2.72,.35-limit/2,0,.15,limit,4.4);
 // Recover the two beacon meshes from the combined landing primitives.
 // The solid base plate stays in the pit, clear of the car.
 const beacons=[];
 base.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,points=g.attributes.position,ids=g.index.array,keep=[];
  for(let i=0;i<ids.length;i+=3){
   if(points.getZ(ids[i])>2.18||points.getZ(ids[i+1])>2.18||points.getZ(ids[i+2])>2.18)
    keep.push(ids[i],ids[i+1],ids[i+2]);
  }
  const part=g.clone();part.setIndex(keep);
  const beacon=new T.Mesh(part,o.material);beacon.position.y=.395;
  root.add(beacon);beacon.userData.surfaceBeacon=true;beacons.push(part);
 });
 // Cover the open front at passing landings. One draw for all overlapping
 // steel slats, mounted inside the shaft and outside the passenger bounds.
 const shutter=new T.InstancedMesh(box,steel,12);
 shutter.name='Car shutter';
 for(let i=0;i<12;i++){
  matrix.makeScale(3.65,.302,.085);
  matrix.setPosition(0,.16+i*.29,1.91+(i%2)*.012);
  shutter.setMatrixAt(i,matrix);
  shutter.setColorAt(i,new T.Color(i===2||i===10?0xffb82b:i%2?0xdddddd:0xffffff));
 }
 shutter.visible=false;
 car.add(shutter);
 const gates=[],landings=[];
 let above=0;
 for(const d of stages(limit)){
  const top=.35-d;
  if(d){
   const panel=car.children[0].clone();panel.position.y+=.29-d;panel.position.z+=.32;root.add(panel);landings.push({panel,d});
   const gap=d-above-4;
   beam(0,top+4+gap/2,2.14,5.5,gap,.16);
   above=d;
  }
  const gate=beam(0,top+1,2.04,4,.15,.12);
  if(d)for(const side of [-1,1])beam(side*1.93,top+2,2.09,.16,4,.22);
  gates.push({gate,d});
 }
 // Only the four long ropes stretch. Keep their brass ferrules at car height.
 const cable=lines.children[0].children[0];
 cable.geometry=cable.geometry.clone();
 const attr=cable.geometry.attributes.position;
 const original=attr.array.slice();
 const markers=root.children.filter(o=>o.userData.surfaceBeacon);
 // Thin decorative details need no triangle tests for HUD occlusion.
 for(const part of [lines,drum,sign])part.traverse(o=>o.userData.labelNonSolid=true);
 const lamp=new T.PointLight(0xd7ebff,5,5,2);lamp.position.y=2.7;car.add(lamp);
 return {root,car,lines,drum,dispose(){
  root.removeFromParent();box.dispose();steel.dispose();beacons.forEach(g=>g.dispose());cable.geometry.dispose();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
 },move(depth,travelling,eyeY=0,riding=false){
  const y=Math.min(0,eyeY);
  const landingY=Math.max(-limit,Math.min(0,Math.round(y/50)*50));
  for(const rails of batches){
   rails.visible=!riding;
   rails.position.y=landingY;
  }
  for(const {m,y:mid,h} of trim)m.visible=Math.abs(mid-y-.35)<h/2+7;
  for(const {panel,d} of landings)panel.visible=!riding&&Math.abs(y+d)<20;
  for(const marker of markers)marker.visible=!riding&&y> -10;
  head.visible=drum.visible=sign.visible=!riding&&y> -10;
  base.visible=!riding&&y<30-limit;
  lines.visible=!riding;
  shutter.visible=travelling;
  car.visible=Math.abs(y+depth)<28;
  lamp.intensity=car.visible?5:0;
  car.position.y=.29-depth;lines.position.y=4.07-depth;
  if(lines.visible&&lines.userData.depth!==depth){
   lines.userData.depth=depth;
   for(let i=0;i<attr.count;i++)if(original[i*3+1]>1)attr.setY(i,original[i*3+1]+depth);
   attr.needsUpdate=true;cable.geometry.computeBoundingSphere();drum.rotation.x=depth/.32;
  }
  for(const {gate,d} of gates)gate.visible=!riding&&Math.abs(d+y)<18&&(travelling||depth!==d);
 }};
}
