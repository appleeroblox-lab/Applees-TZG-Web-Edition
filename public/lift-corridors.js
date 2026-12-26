import * as T from './vendor/three.module.js';
import {X,Z} from './lift-motion.js';
import {paths,west,turn,edge,height} from './lift-paths.js';
import {distanceAt} from './cave-layout.js';

// One tiled mesh per stage, including the two open bends. Portal vertices
// follow the same one-metre survey grid as the main cave mesh.
export function corridors(body,rock){
 const group=new T.Group();
 for(const {z,d} of paths(body)){
  const p=[],uv=[],colors=[],indices=[];
  function quad(a,b,c,e,shade=.66){
   const k=p.length/3;
   const flat=a[2]!==e[2];
   for(const [x,y,v] of [a,b,c,e]){
    p.push(x,y,v);
    uv.push((flat||a[0]!==b[0]?x:v)/4,(flat?v:y)/4);
    colors.push(shade*.74,shade*.8,shade*.92);
   }
   indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function wall(x,a,u,b){
   quad([x,-d,a],[u,-d,b],[u,4-d,b],[x,4-d,a]);
  }
  function slab(x,a,u,b){
   for(const h of [0,4])quad([x,h-d,a],[u,h-d,a],[u,h-d,b],[x,h-d,b],h?.49:.84);
  }
  slab(X-2,Z+2,X+2,turn-2);
  slab(west-2,turn-2,X+2,turn+2);
  slab(west-2,z-2,west+2,turn-2);
  wall(X+2,Z+2,X+2,turn+2);wall(X-2,Z+2,X-2,turn-2);
  wall(west-2,turn+2,X+2,turn+2);wall(west+2,turn-2,X-2,turn-2);
  wall(west-2,z-2,west-2,turn+2);wall(west+2,z+2,west+2,turn-2);
  wall(west-2,z-2,west+2,z-2);
  function point(v,i,h){
   const t=distanceAt(v),x=west+2+(edge(t)-west-2)*i/40;
   return [x,height(body,d,x,t)+h,v];
  }
  for(let i=0;i<40;i++){
   for(const v of [z-2,z+2])quad(point(v,i,0),point(v,i+1,0),point(v,i+1,4),point(v,i,4));
   for(let v=z-2;v<z+2;v++)for(const h of [0,4])
    quad(point(v,i,h),point(v,i+1,h),point(v+1,i+1,h),point(v+1,i,h),h?.49:.84);
  }
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,rock);mesh.userData.depth=d;group.add(mesh);
 }
 return group;
}
