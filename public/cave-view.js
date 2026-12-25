import * as T from './vendor/three.module.js';
import {profile} from './drift/land.js';
import {pools,spines,pillar,entrance,openLength,rimWidth,center,radius,ceiling,length,distanceAt,floorAt} from './cave-layout.js';
import {terrainColor,surfacePalette} from './surface-palette.js';
import {biomeColor} from './earth-biomes.js?v=122';

const span=48, segments=28;
// One shared albedo, using the standard material's single map sample.
// The baked UVs keep texture projection off the fragment shader.
let stoneMap;
function stoneMaterial(options){
 const material=new T.MeshStandardMaterial(options);
 material.name='Cave stone';
 if(typeof document==='undefined')return material;
 if(!stoneMap){
  stoneMap=new T.TextureLoader().load(new URL('./textures/cave-rock.webp',import.meta.url).href);
  stoneMap.colorSpace=T.SRGBColorSpace;
  stoneMap.wrapS=stoneMap.wrapT=T.MirroredRepeatWrapping;
  stoneMap.minFilter=T.LinearMipmapLinearFilter;
 }
 material.map=stoneMap;
 // Compensate for the rock photo's mean linear brightness.
 material.color.multiplyScalar(3.2);
 return material;
}
function rock(body,t){
 const x=center(t),z=entrance.z-t;
 const base=body.name==='Earth'?biomeColor(x,z):terrainColor(body,x,z);
 return base.lerp(new T.Color(surfacePalette(body).accent),.55);
}
// A continuous flattened floor and arch share each cross-section. Rings are
// sampled at absolute stations so streamed neighbours meet at the same edge.
export function tunnel(body,index){
 const vertices=[],colors=[],faces=[],uv=[];
 const stride=segments+1;
 const start=index===0?openLength:index*span, end=Math.min((index+1)*span,length+3);
 const rows=end-start;
 for(let j=0;j<=rows;j++){
  const t=start+(end-start)*j/rows;
  const base=rock(body,t);
  for(let i=0;i<=segments;i++){
   const a=(i%segments)*Math.PI*2/segments;
   uv.push(8*i/segments,t/4.5);
   const ripple=Math.sin(5*a+t*.43)*.16+Math.cos(a*9-t*.81)*.1;
   const u=Math.cos(a),v=Math.sin(a);
   // Blend the wall into a low bank outside the walking line.
   const raw=2.25+(ceiling(t)-2.25+ripple)*v;
   const fade=Math.min(1,(t-openLength)/8);
   const bank=Math.max(0,(Math.abs(u)-.48)/.52);
   const y=Math.max(0,raw)+fade*(v<=0
    ?Math.min(1,Math.max(0,-v*3))*bank*bank*(.25+.13*Math.sin(t*.69+u*5)+.06*Math.sin(t*1.35))
    :v*(.32*Math.sin(t*.36+u*4)+.16*Math.sin(t*.91-u*7)));
   const w=radius(t)+ripple;
   const floorArc=Math.sqrt(1-(2.25/(ceiling(t)-2.25+ripple))**2);
   const side=v<0?Math.sign(u)*Math.min(Math.abs(u)/floorArc,1):u;
   const relief=.24*Math.sin(t*.47+y*1.3+side*3)+.14*Math.cos(t*.93-y*.74);
   const x=center(t)+side*(w+fade*relief*Math.min(1,y/3));
   if(t===openLength){
    // The first enclosed ring has a flat walkable base and an arched roof.
    const angle=Math.PI*i/14;
    const width=i<=14?Math.cos(angle):Math.max(-1,Math.min(1,(i-21)/5));
    const height=i<=14?2.25+3.05*Math.sin(angle):Math.max(0,Math.abs(i-21)-5)*1.125;
    vertices.push(entrance.x+3.5*width,floorAt(t)+height,entrance.z-t);
   }else vertices.push(x,floorAt(t)+y,entrance.z-t);
   const stratum=.68+.12*Math.sin(y*4+t*.23+u*2)+.19*Math.cos(a*7+t*.55);
   colors.push(...base.clone().multiplyScalar(stratum).toArray());
   if(j&&i){
    const k=(j-1)*stride+i-1,l=k+1;
    faces.push(k,l,k+stride,l,l+stride,k+stride);
   }
  }
 }
 if(index===0){
  // Connect the unroofed ramp to the first tunnel ring in the same draw.
  const base=rock(body,0);
  function point(x,y,t,u,v,light){
   vertices.push(entrance.x+x,y,entrance.z-t);
   uv.push(u/4,v/4);
   colors.push(base.r*light,base.g*light,base.b*light);
   return vertices.length/3-1;
  }
  function strip(previous,row){
   if(!previous)return;
   for(let k=1;k<row.length;k++){
    faces.push(previous[k-1],previous[k],row[k-1],previous[k],row[k],row[k-1]);
   }
  }
  let last;
  for(let t=0;t<=openLength;t++){
   const row=[],depth=-floorAt(t);
   for(const side of [-1,1]){
    const x=side*rimWidth(t,side);
    const edge=[point(side*4,0,t,side*4,t,1.25),point(x,0,t,x,t,1.08)];
    const roughness=.14*Math.sin(t*.83+side)*Math.sin(t*Math.PI/openLength);
    for(let h=1;h<=6;h++){
     const y=-depth*h/6;
     const shade=.8+.18*Math.sin(t*2.7+h*.8+side)-h*.045;
     const wall=x+roughness*Math.sin(h*1.4)*Math.min(depth,1);
     edge.push(point(h===6?x:wall,y,t,x+side*y,t,shade));
    }
    // Split the UV seam so the side walls don't stretch across the floor.
    edge.push(point(x,-depth,t,x,t*1.11,.81+.065*Math.sin(t*.44)));
    if(side===-1)row.push(...edge);
    else row.push(...edge.reverse());
   }
   strip(last,row);
   last=row;
  }
  // Close the exposed rock face above the tunnel, leaving its bore open.
  last=null;
  for(let i=0;i<=14;i++){
   const x=vertices[i*3]-entrance.x,y=vertices[i*3+1];
   const row=[];
   for(let j=0;j<=5;j++){
    const v=y*j/5;
    row.push(point(x,v,openLength,x,v,.92-.08*j+.09*Math.cos(i+j)));
   }
   strip(last,row);
   last=row;
  }
 }
 for(const j of [0,rows]){
  if(!j||end!==length+3)continue;
  const k=vertices.length/3;
  for(let i=0;i<segments;i++){
   const offset=3*(j*stride+i);
   const [x,y,z]=vertices.slice(offset,offset+3);
   vertices.push(x,y,z);
   colors.push(...colors.slice(offset,offset+3));
   uv.push(x/4,y/4);
  }
  for(let i=1;i<segments-1;i++){
   faces.push(k,k+i,k+i+1);
  }
 }
 const tips=[];
 // Embed the branching chamber in this strip to avoid extra draw calls.
 for(const [mid,,,,shift,half] of spines){
  const left=Math.max(start,mid-half),right=Math.min(end,mid+half);
  if(right<=left)continue;
  const offset=vertices.length/3;
  // Sample the ellipse densely near the tips. Keep the collision footprint
  // at foot height and let the upper rock lean and flare into the ceiling.
  const levels=16, pitch=levels+1;
  const stations=[left];
  for(let t=left;t<right;t+=.5){
   const steps=Math.abs(t+.25-mid)>half-1?8:1;
   for(let j=1;j<=steps;j++)stations.push(t+.5*j/steps);
  }
  for(let row=0;row<stations.length;row++){
   const t=stations[row],width=pillar(t),roof=ceiling(t);
   if(width===0)for(let h=0;h<=levels;h++)tips.push([vertices.length/3+h,vertices.length/3+h+pitch]);
   const base=rock(body,t).multiplyScalar(.72);
   for(let side=0;side<2;side++){
    const sign=side?1:-1;
    for(let h=0;h<=levels;h++){
     const f=h/levels,y=-.45+(roof+1.2)*f;
     const high=Math.min(1,Math.max(0,(y-1.8)/3));
     const strata=Math.sin(y*1.42+t*.31)+.55*Math.sin(y*3.3-t*.75);
     const lean=.14*Math.cos(y*1.6+mid)+high*(.64*Math.sin(t*.33+y*.58)+.25*strata);
     const flare=.11*Math.exp(-Math.max(0,y)*1.6)+.38*f**4;
     const shape=1+flare+(.035+.055*high)*strata+.045*Math.cos(t*1.28+side+y*.48);
     const x=center(t)+shift+lean+sign*width*shape;
     const z=entrance.z-t+.13*Math.sin(y*1.25+mid)+high*(.58*Math.sin(y*.69+mid)+.22*strata);
     vertices.push(x,floorAt(t)+y,z);
     // Include lateral travel so the texture wraps around the nose.
     uv.push((t+width*.85*(mid-t)/half)/4.5,y/4.5);
     colors.push(...base.clone().multiplyScalar(.91+.055*strata).toArray());
     if(row&&h){
      const k=offset+row*2*pitch+side*pitch+h,prev=k-2*pitch;
      if(side)faces.push(k,k-1,prev,k-1,prev-1,prev);
      else faces.push(k,prev,k-1,k-1,prev,prev-1);
     }
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(faces);
 g.computeVertexNormals();
 // Keep both sides of the texture seam lit alike.
 const n=g.attributes.normal,avg=new T.Vector3(),other=new T.Vector3();
 for(let j=0;j<=rows;j++)tips.push([j*stride,j*stride+segments]);
 for(const [first,last] of tips){
  avg.fromBufferAttribute(n,first).add(other.fromBufferAttribute(n,last)).normalize();
  n.setXYZ(first,avg.x,avg.y,avg.z);
  n.setXYZ(last,avg.x,avg.y,avg.z);
 }
 return g;
}
// One instance batch of low, half-buried stones breaks up the grass edge.
function rimStones(body){
 const material=stoneMaterial({color:rock(body,0),roughness:1});
 const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material,43);
 const pose=new T.Object3D();
 let i=0;
 function add(x,z,w,h,d){
  pose.position.set(entrance.x+x,-h*.42,entrance.z-z);
  pose.scale.set(w,h,d);
  pose.rotation.set(.16*Math.sin(i*3),.42*Math.cos(i*2),.19*Math.sin(i));
  pose.updateMatrix();
  stones.setMatrixAt(i++,pose.matrix);
 }
 for(const side of [-1,1])for(let j=0;j<17;j++){
  const t=j*.92+.75;
  const size=.53+.25*Math.sin(j*2.2+side)+.14*Math.cos(j*.7);
  add(side*(rimWidth(t,side)+size*.59),t,size,size*(.4+.035*t),size*1.55);
 }
 for(let j=0;j<9;j++){
  const size=.7+.28*Math.sin(j*2.4);
  add(j-4,16.1+.27*Math.cos(j*1.8),size*1.34,size*.94,size);
 }
 return stones;
}
export class CaveView{
 constructor(scene){
  this.scene=scene;
  this.anchor=new T.Vector3(entrance.x,0,entrance.z);
  scene.userData.caveTerrain=true;
  this.rock=stoneMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96});
  this.group=new T.Group();
  this.lakes=new T.Group();
  this.group.add(this.lakes);
  const water=new T.MeshStandardMaterial({color:0x288e9e,transparent:true,
   opacity:.69,roughness:.18,side:T.DoubleSide,depthWrite:false});
  for(const {from,to} of pools){
   // Extend beneath the banks. Opaque floors and walls clip the shoreline.
   const mid=(from+to)/2;
   const lake=new T.Mesh(new T.PlaneGeometry(72,to-from+12),water);
   lake.rotation.x=-Math.PI/2;
   lake.position.set(center(mid),floorAt(mid)+.56,entrance.z-mid);
   this.lakes.add(lake);
  }
  this.sections=new Map();
  scene.add(this.group);
  this.fog=new T.Fog(0x0d1019,14,63);
 }
 update(body,crew){
  const inside=!!(crew.onFoot&&crew.inCave);
  if(this.sections.size&&this.body!==body)this.trim(Infinity);
  if(this.body!==body){
   this.rim?.removeFromParent();
   this.rim?.material.dispose();
   this.rim?.geometry.dispose();
   this.rim?.dispose();
   this.rim=body.solid?rimStones(body):null;
   if(this.rim)this.scene.add(this.rim);
   const field=profile(body);
   this.hasWater=!!field?.wet&&!field.methane;
   this.body=body;
  }
  if(this.rim)this.rim.visible=!inside||distanceAt(crew.pos.z)<90;
  this.group.visible=!!body.solid;
  this.station=inside?distanceAt(crew.pos.z):0;
  this.lakes.visible=inside&&this.hasWater;
  for(const lake of this.lakes.children)lake.visible=Math.abs(distanceAt(lake.position.z)-this.station)<70;
  if(!inside){
   // The player can see into the tunnel before crossing its threshold.
   const near=crew.pos.distanceToSquared(this.anchor)<90*90;
   this.trim(near?0:-2);
   for(let i=0;body.solid&&i<=(near?2:0);i++){
    if(this.sections.has(i))continue;
    const start=new T.Mesh(tunnel(body,i),this.rock);
    this.sections.set(i,start);
    this.group.add(start);
   }
   return;
  }
  const t=distanceAt(crew.pos.z),current=Math.floor(t/span);
  this.trim(current);
  for(let i=Math.max(0,current-2);i<=current+2&&i*span<length+3;i++){
   if(this.sections.has(i))continue;
   const m=new T.Mesh(tunnel(body,i),this.rock);
   this.group.add(m);
   this.sections.set(i,m);
  }
 }
 trim(current){
  for(const [i,m] of this.sections)if(Math.abs(current-i)>2){
   m.removeFromParent();
   m.geometry.dispose();
   this.sections.delete(i);
  }
 }
 render(draw){
  if(this.station<14)return draw();
  // Fade daylight underground. Held and placed torch point lights stay intact.
  const daylight=[];
  const factor=Math.max(.009,1-(this.station-14)/24);
  this.scene.traverseVisible(light=>{
   if(light.isHemisphereLight||light.isDirectionalLight||light.isAmbientLight){
    daylight.push([light,light.intensity]);
    light.intensity*=factor;
   }
  });
  const {fog,background}=this.scene;
  this.scene.fog=this.fog;
  this.scene.background=this.fog.color;
  try{return draw()}finally{
   for(const [light,intensity] of daylight)light.intensity=intensity;
   Object.assign(this.scene,{fog,background});
  }
 }
}
