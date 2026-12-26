// Only the visible surface is sampled. No chunks, resources or colliders.
import {height,SEA} from './drift/land.js?v=328.2';
import {biomeColor} from './earth-biomes.js?v=122';

self.onmessage=({data:{p,cx,cz,size,extent,soil,rock}})=>{
 const step=extent/size, stride=size+2;
 const samples=new Float32Array(stride*stride);
 const rgba=new Uint8Array(size*size*4);
 const coord=i=>(i+.5-size/2)*step;
 for(let j=-1;j<=size;j++)for(let i=-1;i<=size;i++){
  const y=height(cx+coord(i),cz+coord(j),p);
  samples[(j+1)*stride+i+1]=p.wet?Math.max(y,SEA):y;
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const k=(j+1)*stride+i+1;
  const dx=(samples[k+1]-samples[k-1])/(2*step);
  const dz=(samples[k+stride]-samples[k-stride])/(2*step);
  const light=.34+.78*Math.max(0,(.79+.51*dx-.34*dz)/Math.sqrt(1+dx*dx+dz*dz));
  const t=Math.min(1,Math.max(0,(samples[k]-8)/17)),stone=t*t*(3-2*t);
  const base=p.earth?biomeColor(cx+coord(i),cz+coord(j)).toArray():soil;
  const offset=4*(j*size+i);
  for(let c=0;c<3;c++)rgba[offset+c]=Math.min(255,255*light*(base[c]+stone*(rock[c]-base[c])));
  rgba[offset+3]=255;
 }
 self.postMessage({cx,cz,rgba},[rgba.buffer]);
};
