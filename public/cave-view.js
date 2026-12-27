import * as T from './vendor/three.module.js';
import {profile} from './drift/land.js';
import {throat,branches,branchX,passage,bands,depthLimit,geology,strata,pools,spines,pillar,entrance,openLength,rimWidth,center,radius,ceiling,length,distanceAt,floorAt} from './cave-layout.js';
import {terrainColor,surfacePalette} from './surface-palette.js';
import {biomeColor} from './earth-biomes.js?v=122';

import {chamberAt,chambers,link,bank} from './lift-paths.js';
import {cavern,passageMesh} from './lift-corridors.js';
const span=48, segments=28;
// The molten lake continues past the walkable shelf into the far fog.
const endOfLake=length+68;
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
 material.color.multiplyScalar(1.85);
 return material;
}
function rock(body,t,level){
 const x=center(t),z=entrance.z-t,depth=level??-floorAt(t,body);
 const base=body.name==='Earth'?biomeColor(x,z):terrainColor(body,x,z);
 const tint=new T.Color(surfacePalette(body).accent);
 const lunar=body.name==='Moon',icy=geology(body,x,z)==='ice';
 const stone=new T.Color(lunar?0xaaa6a3:icy?0x8faebf:body.volcanic?0x955848:0x958779).lerp(tint,.19);
 const layer=strata(body,depth);
 if(body.name!=='Earth'){
  // Carry the local mineral palette through the landing, link and tunnel.
  const bedrock=base.clone().lerp(tint,.32);
  if(lunar)bedrock.lerp(new T.Color(0xa09f9e),.56);
  else if(icy)bedrock.lerp(stone,.26);
  if(layer==='surface')return base.lerp(bedrock,Math.max(0,Math.min(1,depth/bands(body).stone)));
  if(layer==='stone')return bedrock;
  if(layer==='slate')return bedrock.multiplyScalar(.55);
  if(layer==='iron')return bedrock.lerp(new T.Color(0x92553c),lunar?.12:.32).multiplyScalar(.7);
  return bedrock.multiplyScalar(.37).lerp(new T.Color(0x572f27),.18);
 }
 if(layer==='surface')return base.lerp(stone,Math.min(1,depth/bands(body).stone));
 if(layer==='stone')return stone;
 if(layer==='slate')return stone.multiplyScalar(.43).lerp(new T.Color(0x354055),.38);
 if(layer==='iron')return new T.Color(0x895644).lerp(stone,.2+.19*Math.sin(t*.75));
 return new T.Color(layer==='fractured'?0x55403d:0x38252b).lerp(stone,.09);
}
// Local coordinates keep veins aligned across streamed sections. Emission is
// baked into the rock shader instead of adding a point light for every seam.
function mineralShader(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vStone;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vStone=position;');
  shader.fragmentShader='varying vec3 vStone;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec3 p=vStone;
   #ifdef USE_MAP
   if(neutralRock>0.5){
    float albedo=dot(sampledDiffuseColor.rgb,vec3(.299,.587,.114));
    diffuseColor.rgb*=albedo/max(sampledDiffuseColor.rgb,vec3(.001));
   }
   #endif
   float station=16.-p.z;
   if(station<40.&&p.y< -24.)station=65.-p.y*3.+p.z;
   // Indirect bounce retains the stone texture in shadow, including dark slate.
   totalEmissiveRadiance+=diffuseColor.rgb*.32*smoothstep(12.,35.,station);
   if(station>18.){
   float heat=smoothstep(0.,4.,-p.y-caveCrack);
   vec2 a=vec2(p.x+.63*p.y,p.z+.82*p.y);
   // Fractured basalt follows warped joint lines across the rock.
   a+=.24*sin(a.yx*2.1)+.07*sin(a.xy*6.7+a.yx*4.5)+.026*sin(a.yx*17.);
   vec2 fault=abs(fract(mat2(.29,.16,-.13,.42)*a)-.5);
   float seam=min(min(fault.x,fault.y),abs(fault.x+fault.y-.69))*6.;
   float vein=(1.-smoothstep(.012,.078,seam))*(.62+.38*sin(a.x*1.8+a.y));
   float lake=smoothstep(1278.,1288.,station)*(1.-smoothstep(.04,.32,p.y+caveLimit));
   float basalt=smoothstep(.42,1.35,abs(seam));
   vec3 molten=mix(vec3(2.6,.52,.038),vec3(.62,.036,.008),basalt);
   totalEmissiveRadiance+=molten*(heat*vein*.55+lake*(1.-.7*basalt));
   float glow=pow(max(0.,sin(station*.18+.6*sin(p.x*.24))),8.);
   totalEmissiveRadiance+=vec3(.033,.19,.21)*glow*(.12+vein)*(1.-heat)*smoothstep(18.,38.,station);
   }
  `);
  shader.uniforms.neutralRock=material.userData.neutral;
  shader.uniforms.caveLimit=material.userData.limit;
  shader.uniforms.caveCrack=material.userData.crack;
  shader.fragmentShader='uniform float caveLimit,caveCrack,neutralRock;\n'+shader.fragmentShader;
 };
 material.userData.neutral={value:0};
 material.userData.limit={value:depthLimit()};
 material.userData.crack={value:bands().ore};
}
// A continuous flattened floor and arch share each cross-section. Rings are
// sampled at absolute stations so streamed neighbours meet at the same edge.
export function tunnel(body,index){
 const vertices=[],colors=[],faces=[],uv=[];
 const stride=segments+1;
 const start=index===0?openLength:index*span, end=Math.min((index+1)*span,endOfLake);
 const rows=end-start;
 for(let j=0;j<=rows;j++){
  const t=start+(end-start)*j/rows;
  const base=rock(body,t);
  const width=radius(t),axis=center(t),roof=ceiling(t),ground=floorAt(t,body);
  const door=chambers(body).find(r=>Math.abs(t-r.at)<=3);
  const mouth=door||branches.find(b=>Math.abs(t-b.at)<=4);
  const opening=door&&t>door.at-3?door:branches.find(b=>t>b.at-4&&t<=b.at+4);
  for(let i=0;i<=segments;i++){
   const a=(i%segments)*Math.PI*2/segments;

   const arch=i<=14;
   const ripple=.19*Math.sin(5*a+t*.43)+.11*Math.cos(9*a-t*.81);
   const side=arch?Math.cos(a):Math.max(-1,Math.min(1,(i-21)/5));
   const portal=mouth&&side*mouth.side>0;
   const fade=throat(t);
   const wall=door&&portal?3+1.65*Math.sqrt(1-((t-door.at)/3)**2):portal?4-.95*((t-mouth.at)/4)**2:
    2.25+fade*(1.3+.43*Math.sin(t*.45+side*2));
   const x=axis+side*width;
   const y=arch?wall+(roof-wall+ripple)*Math.sin(a):
    wall*Math.max(0,Math.abs(i-21)-5)/2;
   const rough=fade*(.24*Math.sin(t*.47+y*1.3+side*3)+.14*Math.cos(t*.93-y*.74));
   const bank=portal?0:fade*Math.abs(side)**8*(.24+.11*Math.sin(t*.65+side));
   vertices.push(x+(portal?0:side*rough*Math.min(1,y/3)),
    ground+y+bank*Math.max(0,1-y/2),entrance.z-t);
   // Floor mapping stays at a constant metre scale through wide halls.
   const u=arch?axis-width-wall-(Math.PI-a)*(width+roof-wall)*.5:
    x+Math.sign(side)*y;
   uv.push(u/4,t/4);
   const stratum=.68+.12*Math.sin(y*4+t*.23+side*2)+.19*Math.cos(a*7+t*.55);
   colors.push(...base.clone().multiplyScalar(stratum).toArray());
   if(j&&i){
    if(opening&&(opening.side===1?i>=27:i===15||i===16))continue;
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
   const row=[],depth=-floorAt(t,body);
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
  if(!j||end!==endOfLake)continue;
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
     vertices.push(x,floorAt(t,body)+y,z);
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
 // The open side of each portal shares all nine floor and roof samples
 // with the main passage. Sweep a closed perimeter into a side chamber.
 for(const b of branches){
  if(b.at<start||b.at>=end)continue;
  const offset=vertices.length/3,ring=20;
  for(let d=0;d<=b.len;d++){
   const {mid,width,roof}=passage(b,d);
   for(let i=0;i<ring;i++){
    const q=i<=8?i/4-1:i===9?1:i<=18?1-(i-10)/4:-1;
    const t=mid+q*width;
    const x=branchX(b,d,t);
    const h=i<=8?0:i===9||i===19?1.525:3.05+(roof-3.05)*(1-q*q);
    const y=floorAt(t,body)+h;
    vertices.push(x,y,entrance.z-t);
    const u=i<=8?t:i===9?t+2:i===19?t-2:mid+width+4+(1-q)*width;
    uv.push(u/4,x/4);
    colors.push(...rock(body,t).multiplyScalar(.73+.09*Math.sin(t+d*.4)).toArray());
    if(d){
     const k=offset+d*ring+i,l=offset+d*ring+(i+1)%ring;
     faces.push(k,l,k-ring,l,l-ring,k-ring);
    }
   }
  }
  const last=offset+b.len*ring;
  for(let i=0;i<8;i++){
   const k=last+i,l=last+18-i;
   faces.push(k,k+1,l,k+1,l-1,l);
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
  mineralShader(this.rock);
  this.hotSky=new T.Color(0xffad79);
  this.hotGround=new T.Color(0xff652c);
  this.fill=new T.HemisphereLight(0xc7dcff,0xa09486,0);
  scene.add(this.fill);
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
  this.fog=new T.Fog(0x1c2636,18,63);
  this.rooms=new Map();this.links=new Map();
 }
 update(body,crew){
  const inside=!!(crew.onFoot&&crew.inCave);
  if(this.sections.size&&this.body!==body)this.trim(Infinity);
  if(this.body!==body){
   for(const mesh of this.rooms.values()){mesh.removeFromParent();mesh.geometry.dispose()}
   this.rooms.clear();
   this.rim?.removeFromParent();
   this.rim?.material.dispose();
   this.rim?.geometry.dispose();
   this.rim?.dispose();
   this.rim=body.solid?rimStones(body):null;
   if(this.rim)this.scene.add(this.rim);
   this.rock.userData.neutral.value=body.name==='Earth'?0:1;
   const field=profile(body);
   this.hasWater=!!field?.wet&&!field.methane;
   const limit=depthLimit(body);
   this.rock.userData.limit.value=limit;
   this.rock.userData.crack.value=limit===depthLimit()?bands(body).ore:bands(body).magma;
   for(const lake of this.lakes.children)lake.position.y=floorAt(distanceAt(lake.position.z),body)+.56;
   this.body=body;
  }
  // Landing meshes are fixed in world space while the shaft moves between
  // surveyed locations. Keep them cached but outside the rider's render pass.
  if(crew.onFoot&&crew.lift?.riding){
   this.group.visible=false;
   if(this.rim)this.rim.visible=false;
   this.station=50+crew.lift.depth*3;
   return;
  }
  if(this.rim)this.rim.visible=!inside||distanceAt(crew.pos.z)<90;
  this.group.visible=!!body.solid;
  this.station=inside?distanceAt(crew.pos.z):0;
  const inShaft=inside&&crew.lift?.underground();
  const level=inside&&chamberAt(body,crew.pos.y);
  const room=level&&Math.hypot(crew.pos.x-level.x,crew.pos.z-level.z)<110&&level;
  const nearTunnel=level&&Math.hypot(crew.pos.x-bank(level.at),this.station-level.at)<72;
  const visible=new Set();
  if(level&&(inShaft||nearTunnel)){
   for(const chunk of link(body,level).chunks){
    if(Math.hypot(crew.pos.x-chunk.x,crew.pos.z-chunk.z)>111)continue;
    visible.add(chunk);
    if(this.links.has(chunk))continue;
    const mesh=passageMesh(body,level,chunk,this.rock,rock(body,level.at));
    this.links.set(chunk,mesh);this.group.add(mesh);
   }
  }
  for(const [chunk,mesh] of this.links)if(!visible.has(chunk)){
   mesh.removeFromParent();mesh.geometry.dispose();this.links.delete(chunk);
  }
  if(room&&!this.rooms.has(room.d)){
   const tint=rock(body,room.d*3,room.d).lerp(new T.Color(0x938d87),body.name==='Earth'?.24:0);
   const mesh=cavern(room,this.rock,tint);
   this.rooms.set(room.d,mesh);this.group.add(mesh);
  }
  for(const [depth,mesh] of this.rooms)mesh.visible=room?.d===depth;
  // The elevator chambers are enclosed. Keep the tunnel cached for the return.
  const atCar=room&&Math.hypot(crew.pos.x-room.x,crew.pos.z-room.z)<6;
  const isolated=inShaft&&(atCar||!nearTunnel)&&crew.pos.y< -14;
  for(const mesh of this.sections.values())mesh.visible=!isolated;
  if(isolated){
   this.station=50-crew.pos.y*3;
   if(this.rim)this.rim.visible=false;
   this.lakes.visible=false;
   return;
  }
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
  for(let i=Math.max(0,current-2);i<=current+2&&i*span<endOfLake;i++){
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
  // Indirect skylight keeps the suit and the ground legible even at night.
  const hot=Math.max(0,Math.min(1,(this.station-1220)/64));
  this.fill.color.set(0xc7dcff).lerp(this.hotSky,hot);
  this.fill.groundColor.set(0x9892a3).lerp(this.hotGround,hot);
  this.fill.intensity=(1.85+hot*.68)*(1-factor);
  const {fog,background}=this.scene;
  this.scene.fog=this.fog;
  this.scene.background=this.fog.color;
  try{return draw()}finally{
   this.fill.intensity=0;
   for(const [light,intensity] of daylight)light.intensity=intensity;
   Object.assign(this.scene,{fog,background});
  }
 }
}
