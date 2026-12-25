import * as T from './vendor/three.module.js';

// Blender exports one mesh, packed float attributes and embedded JPEGs.
// Decode only that subset so a mineral doesn't pull in another Three build.
export async function decodeResource(buffer,decodeImage=async blob=>{
 const bitmap=await createImageBitmap(blob,{colorSpaceConversion:'none'});
 const texture=new T.Texture(bitmap);
 texture.flipY=false;
 texture.colorSpace=T.SRGBColorSpace;
 texture.needsUpdate=true;
 return texture;
}){
 const header=new DataView(buffer);
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error('Invalid GLB');
 const size=header.getUint32(12,true);
 const data=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
 const base=28+size;
 const maps=await Promise.all(data.images.map(image=>{
  const v=data.bufferViews[image.bufferView];
  return decodeImage(new Blob([new Uint8Array(buffer,base+(v.byteOffset||0),v.byteLength)],{type:image.mimeType}));
 }));
 function attr(index){
  const a=data.accessors[index],v=data.bufferViews[a.bufferView];
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  const width={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  return new T.BufferAttribute(new Type(buffer,base+(v.byteOffset||0)+(a.byteOffset||0),width*a.count),width);
 }
 const root=new T.Group(),node=data.nodes[0];
 for(const primitive of data.meshes[node.mesh].primitives){
  const a=primitive.attributes,g=new T.BufferGeometry();
  g.setAttribute('position',attr(a.POSITION));
  g.setAttribute('normal',attr(a.NORMAL));
  g.setAttribute('uv',attr(a.TEXCOORD_0));
  g.setIndex(attr(primitive.indices));
  const m=data.materials[primitive.material],p=m.pbrMetallicRoughness;
  const map=maps[data.textures[p.baseColorTexture.index].source];
  const glass=m.extensions?.KHR_materials_transmission?.transmissionFactor||0;
  const mat=new T.MeshStandardMaterial({map,metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,
   emissive:new T.Color().fromArray(m.emissiveFactor||[0,0,0]),emissiveMap:map,
   emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength||1,
   transparent:glass>0,opacity:1-glass*.42});
  const mesh=new T.Mesh(g,mat);
  if(node.rotation)mesh.quaternion.fromArray(node.rotation);
  if(node.scale)mesh.scale.fromArray(node.scale);
  root.add(mesh);
 }
 const box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3());
 const dimensions=box.getSize(new T.Vector3());
 for(const child of root.children)child.position.sub(center);
 root.scale.setScalar(1/Math.max(...dimensions.toArray()));
 return root;
}
const cache=new Map();
export function releaseResource(group){
 if(!group?.userData.resource)return;
 const key=group.userData.resource,entry=cache.get(key);
 group.clear();
 delete group.userData.resource;
 if(--entry.users===0){
  cache.delete(key);
  entry.promise.then(root=>{
   const textures=new Set();
   for(const m of root?.children||[]){
    textures.add(m.material.map);
    m.geometry.dispose();
    m.material.dispose();
   }
   for(const texture of textures){texture.image?.close?.();texture.dispose()}
  });
 }
}
export function showResource(group,id){
 if(group.userData.resource===id)return;
 releaseResource(group);
 let entry=cache.get(id);
 if(!entry){
  const url=new URL('./models/resources/'+id+'.glb',import.meta.url);
  const promise=fetch(url).then(r=>{
   if(!r.ok)throw Error(r.statusText);
   return r.arrayBuffer();
  }).then(buffer=>decodeResource(buffer)).catch(e=>{console.warn('Resource model',id,e);return null});
  entry={promise,users:0};
  cache.set(id,entry);
 }
 entry.users++;
 group.userData.resource=id;
 entry.promise.then(root=>{
  if(group.userData.resource!==id||cache.get(id)!==entry||group.children.length)return;
  if(root)group.add(root.clone());
  else if(group.parent?.isMesh)group.parent.material.visible=true;
 });
}
