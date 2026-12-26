import * as T from './vendor/three.module.js';
import {X,Z} from './lift-motion.js';
import {ground,radius} from './lift-paths.js';

// One continuous rock shell around the shaft. The inner ring follows the
// rectangular lift opening. Outside it, the walkable floor flares into a dome.
export function cavern(r,material,stone){
 const p=[],uv=[],colors=[],indices=[],segments=96,steps=28;
 // Duplicate seam rings so no triangle interpolates between cylindrical
 // wall UVs and the planar floor or roof coordinates.
 for(const [start,end] of [[0,12],[12,20],[20,steps]])for(let j=start;j<=end;j++){
  for(let i=0;i<=segments;i++){
   const a=i*Math.PI*2/segments,h=Math.cos(a),k=Math.sin(a);
   const side=Math.min(2.65/Math.abs(h),2/Math.abs(k)),rim=radius(r,a);
   const rib=.58*Math.sin(7*a+r.phase)+.33*Math.cos(15*a-r.phase);
   const rough=Math.cos(11*a+j*.72+r.phase)*.45+.19*Math.sin(29*a-j);
   let distance,y;
   if(j<=12){
    distance=side+(rim-side)*j/12;
    y=ground(r,distance*h,distance*k);
   }else{
    const f=(j-12)/16,angle=f*Math.PI*.5;
    distance=side+(rim-side)*Math.cos(angle)+Math.sin(f*Math.PI)*(1.6+rib+rough);
    y=ground(r,distance*h,distance*k)+Math.sin(angle)*(r.height+rib*1.4+rough*1.5);
   }
   if(i>=45&&i<=51&&j>=12&&j<=15){
    distance=rim;
    y=ground(r,rim*h,rim*k)+(j-12)/3*(3+1.65*Math.sqrt(1-((i-48)/3)**2));
   }
   const u=h*distance,v=k*distance;
   p.push(X+u,y,Z+v);
   if(start!==12)uv.push(u/4,v/4);
   else uv.push(a*r.span/4,(y+r.d)/4);
   const occlusion=1-.38*Math.exp(-Math.abs(j-12)*.88);
   const shade=(.89+.14*rough+.11*rib)*(j>22?.74:1)*occlusion;
   colors.push(stone.r*shade,stone.g*shade,stone.b*shade);
   if(i&&j>start&&!(i>45&&i<=51&&j>12&&j<=15)){
    const b=p.length/3-1;
    indices.push(b-segments-2,b-1,b,b-segments-2,b,b-segments-1);
   }
  }
 }
 // Tapered hanging formations are merged into the same mesh. Their
 // tips stay above walking clearance, including on the lowest ceiling.
 for(let k=0;k<32;k++){
  const a=k*2.399+r.phase,rad=radius(r,a)*(.42+.29*Math.sin(k*1.79)**2);
  const u=Math.cos(a)*rad,v=Math.sin(a)*rad;
  const tip=r.height*(.42+.36*Math.cos(2.31*k+r.phase)**2)+1;
  const w=.4+Math.sin(k*4.17+r.phase)**2;
  for(let j=0;j<4;j++)for(let i=0;i<=7;i++){
   const t=i*2*Math.PI/7,s=w*[.015,.24,.67,1.47][j]*(1+.16*Math.sin(3*t+k));
   const y=tip+(r.height+4-tip)*[0,.17,.52,1][j];
   p.push(X+u+s*Math.cos(t)+.13*j,y-r.d,Z+v+s*Math.sin(t));
   uv.push(t*w*.21,y*.26);
   const light=.46+.12*j+.09*Math.cos(t*3);
   colors.push(light*stone.r,light*stone.g,light*stone.b);
   const b=p.length/3-1;
   if(i&&j)indices.push(b-9,b-1,b,b-9,b,b-8);
  }
 }
 const geometry=new T.BufferGeometry();
 for(const [name,data,n] of [['position',p,3],['uv',uv,2],['color',colors,3]])
  geometry.setAttribute(name,new T.Float32BufferAttribute(data,n));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,material);mesh.name='Mining cavern '+r.d;return mesh;
}

import {section} from './lift-paths.js';
export function passageMesh(body,r,chunk,material,stone){
 const p=[],colors=[],uv=[],indices=[],stride=19;
 const rows=r.route.rows;
 for(let j=chunk.i;j<=chunk.i+22&&j<rows.length;j++){
  const row=rows[j],points=Array.from({length:7},(_,i)=>section(body,r,row,i));
  function point(i,h,u){
   const a=points[i],q=(i-3)/3;
   const bulge=q*row.fade*Math.sin(h/a.roof*Math.PI)*(.48+.26*Math.sin(row.s*.83+h));
   p.push(a.x+bulge*row.dx,a.y+h,a.z+bulge*row.dz);
   uv.push(u/4,row.s/4);
   const light=.78+.12*Math.cos(row.s*.68+i+h)+.1*Math.sin(row.s*.17);
   colors.push(light*stone.r,light*stone.g,light*stone.b);
  }
  for(let i=0;i<=6;i++)point(i,0,i*1.2);
  for(let i=1;i<=2;i++)point(6,points[6].roof*i/3,7.2+i);
  for(let i=6;i>=0;i--)point(i,points[i].roof,10.2+(6-i)*1.4);
  for(let i=2;i>=0;i--)point(0,points[0].roof*i/3,21.6-i);
  if(j>chunk.i)for(let i=0;i<stride-1;i++){
   const base=(j-chunk.i)*stride,a=base+i,b=a+1;
   indices.push(a-stride,b-stride,a,a,b-stride,b);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(indices);g.computeVertexNormals();
 return new T.Mesh(g,material);
}
