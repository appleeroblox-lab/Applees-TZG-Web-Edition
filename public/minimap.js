import {signedAltitude,entrance,center,radius,length,passage,branchX,branches,pillar,spines} from './cave-layout.js';
import {chambers,link,rim} from './lift-paths.js';
import {terrain} from './drift/state.js'
import {height,SEA} from './drift/land.js'
import {minimapLava} from './volcanic-terrain.js?v=196';
import {showMenu,hideMenu,menuVisible} from './menu-motion.js?v=187';
import * as T from './vendor/three.module.js';
import {earthBiome,biomeCell,BIOME_SPACING} from './earth-biomes.js?v=122';
import {surfacePalette} from './surface-palette.js?v=119';

import {roadRoutes} from './surface-roads.js?v=170';
import {CRAFT_LAYOUT,TRADE_LAYOUT} from './surface-layout.js';
import {baseSite} from './planet-base-layout.js?v=100';
const legend=[['trade','Trade Center','#ff7378'],['craft','Craft Center','#56caff'],['launch','Launch Pad','#d9efff'],['tower','Tower','#b698ff'],['biome','Biome','#9fef6f']];
export function mapPoint(x,z,origin,range=300,radius=110){const dx=(x-origin.x)/range*radius,dz=(z-origin.z)/range*radius,length=Math.hypot(dx,dz),edge=length>radius-12,k=edge?(radius-12)/length:1;return {x:128+dx*k,y:128+dz*k,edge,angle:Math.atan2(dz,dx)}}
export function minimapMarkers(body,economy,origin){if(!body?.solid)return [];if(terrain.field){
 const markers=[{kind:'launch',name:'Center Station / Launch Pad',x:0,z:0}]
 if(terrain.field.earth)markers.push({kind:'trade',name:'Trading Center',...TRADE_LAYOUT},{kind:'craft',name:'Crafting Center',...CRAFT_LAYOUT},{kind:'tower',name:'Control tower',x:-42,z:-16},{kind:'tower',name:'TZG HQ',x:26,z:-37})
 markers.push({kind:'craft',name:'TZG Base',x:terrain.field.earth?-14:-26,z:terrain.field.earth?-42:-21})

 if(terrain.field.earth){for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){const cell=biomeCell(Math.round(origin.x/BIOME_SPACING)+x,Math.round(origin.z/BIOME_SPACING)+z);markers.push({kind:'biome',name:earthBiome(cell.x,cell.z).name,x:cell.x,z:cell.z})}}
 return markers
 }if(body.proto)return [{kind:'launch',name:'Center Launch Pad',x:0,z:0}];const markers=[{kind:'launch',name:'Center Station / Launch Pad',x:0,z:0}];if(body.name==='Earth'){markers.push({kind:'trade',name:'Trade Center',...TRADE_LAYOUT},{kind:'craft',name:'Craft Center',...CRAFT_LAYOUT},{kind:'tower',name:'Tower',x:-32,z:-15});for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){const cell=biomeCell(Math.round(origin.x/BIOME_SPACING)+x,Math.round(origin.z/BIOME_SPACING)+z);markers.push({kind:'biome',name:earthBiome(cell.x,cell.z).name,x:cell.x,z:cell.z})}}else{const site=baseSite(body);if(site)markers.push({kind:'craft',name:'Surface Base',x:site.x,z:site.z})}return markers}
export const MAP_CHUNK_SIZE=96;
export function panMapOrigin(start,dx,dy,width,height,range=MAP_CHUNK_SIZE/2){return {x:start.x-dx/Math.max(1,width)*range*2,z:start.z-dy/Math.max(1,height)*range*2}}
export function hudRangeTarget(surface,crew,speed=0){return 43+14.5*T.MathUtils.smoothstep(speed,.1,crew.onFoot?2:5)}
export const MAP_ZOOM_MIN=12,MAP_ZOOM_MAX=983;
export function squareMapPoint(x,z,origin,range=48){const dx=(x-origin.x)/range*114,dz=(z-origin.z)/range*114,d=Math.max(Math.abs(dx),Math.abs(dz)),k=d>102?102/d:1;return {x:128+dx*k,y:128+dz*k,rawX:128+dx,rawY:128+dz,edge:d>102,outside:d>114,angle:Math.atan2(dz,dx)}}
export function minimapPlacement(nav,obstacles,viewport,scale=.8){
 const topBlocks=obstacles.filter(r=>!r.reserved),controls=obstacles.filter(r=>r.reserved),rights=[10,...controls.map(r=>viewport.width-r.left+8)];let best=null;
 for(const right of rights){if(right<10||right+140*.45>viewport.width-8)continue;const maxScale=Math.min(scale,(viewport.width-right-8)/140);let top=Math.max(58,(nav?.bottom||48)+8);const left=viewport.width-right-140*maxScale,edge=viewport.width-right;
 for(const r of [...topBlocks].sort((a,b)=>(a?.top||0)-(b?.top||0)))if(r&&r.width>0&&r.height>0&&r.right>left&&r.left<edge&&r.bottom>top&&r.top<top+152*maxScale)top=Math.max(top,r.bottom+8);
 let bottom=viewport.height-10;for(const r of controls)if(r.width>0&&r.height>0&&r.right>left&&r.left<edge&&r.bottom>top)bottom=Math.min(bottom,r.top-8);
 const fit=Math.min(maxScale,(bottom-top)/152);if(fit<=0)continue;const candidate={top,right,scale:fit},score=fit-right*.00001;if(!best||score>best.score)best={...candidate,score};}
 return best||{top:Math.max(58,(nav?.bottom||48)+8),right:10,scale:.35}
}

function icon(c,kind,x,y,size=13){const s=size/16;c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=1.7;c.strokeStyle='#092a45';c.fillStyle=legend.find(l=>l[0]===kind)?.[2]||'#fff';if(kind==='craft'){c.fillRect(-6,-2,12,10);c.strokeRect(-6,-2,12,10);c.beginPath();c.moveTo(-9,-2);c.lineTo(0,-10);c.lineTo(9,-2);c.closePath();c.fill();c.stroke();c.fillStyle='#164869';c.fillRect(-2,2,4,6);if(kind==='craft'){c.strokeStyle='#fff';c.beginPath();c.moveTo(1,-8);c.lineTo(7,-13);c.stroke()}}else if(kind==='trade'){c.fillRect(-7,-2,14,10);for(let i=0;i<4;i++){c.fillStyle=i%2?'#fff':'#ff7378';c.fillRect(-8+i*4,-7,4,6)}c.strokeRect(-8,-7,16,6)}else if(kind==='biome'){c.fillStyle='#795b4a';c.fillRect(-2,2,4,7);c.fillStyle='#87d95d';c.beginPath();c.arc(0,-3,7,0,7);c.fill();c.stroke()}else{c.beginPath();c.ellipse(0,6,8,4,0,0,7);c.fill();c.stroke();c.fillRect(-3,-7,6,13);c.strokeRect(-3,-7,6,13);c.beginPath();c.moveTo(-4,-7);c.lineTo(0,-13);c.lineTo(4,-7);c.closePath();c.fill();c.stroke()}c.restore()}
// One terrain raster per view. Marker movement and heading render every frame;
// cached terrain scrolls in world coordinates instead of jumping at cache boundaries.
// The roof projection is rebuilt only when world geometry changes. Checks and
// drawing still happen on every frame, independently of the terrain raster.
export function mapStructures(body,economy,origin=null,range=Infinity){
 const columns=new Map(),add=p=>{if(p.body!==body.id||['torch','ladder'].includes(p.type)||origin&&(Math.abs(p.x-origin.x)>range+32||Math.abs(p.z-origin.z)>range+32))return;const key=p.x+','+p.z,old=columns.get(key);if(!old||old.y<p.y)columns.set(key,{...p,color:economy?.definition?.(p.type)?.color||(/wood|log/.test(p.type)?'#a87950':'#929b9c')})};
 for(const p of economy?.placements||[])add(p);

 return [...columns.values()]
}
export function caveMapActive(crew){
 return !!(crew.onFoot&&crew.inCave&&crew.pos.y< -10);
}
// Paint the same world coordinates as the tunnel, side passages and lift rooms.
function paintCave(c,body,origin,range){
 c.fillStyle='#15202b';c.fillRect(0,0,256,256);
 c.save();c.translate(128,128);c.scale(114/range,114/range);c.translate(-origin.x,-origin.z);
 const span=range*1.14,station=entrance.z-origin.z;
 const strip=(start,end,point)=>{
  if(start>=end)return;
  c.beginPath();
  for(let i=start;i<=end;i++)c.lineTo(...point(i,1));
  for(let i=end;i>=start;i--)c.lineTo(...point(i,-1));
  c.closePath();c.fill();
 };
 c.fillStyle='#81949f';
 strip(Math.max(0,Math.floor(station-span)),Math.min(length,Math.ceil(station+span)),
  (t,side)=>[center(t)+side*radius(t),entrance.z-t]);
 for(const b of branches){
  if(Math.abs(station-b.at)>span+34)continue;
  strip(0,b.len,(d,side)=>{
   const {mid,width}=passage(b,d),t=mid+side*width;
   return [branchX(b,d,t),entrance.z-t];
  });
 }
 for(const r of chambers(body)){
  if(Math.abs(r.at-station)>span+42)continue;
  const {rows}=link(body,r);
  strip(0,rows.length-1,(i,side)=>{
   const p=rows[i];return [p.x+side*p.dx*p.w,p.z+side*p.dz*p.w];
  });
  c.beginPath();
  for(let i=0;i<96;i++){const p=rim(r,i);c.lineTo(p.x,p.z)}
  c.fill();
  c.fillStyle='#ffcf65';c.fillRect(r.x-2.65,r.z-2,5.3,4);c.fillStyle='#81949f';
 }
 c.fillStyle='#15202b';
 for(const [mid,,,,offset,half] of spines)if(Math.abs(station-mid)<span+half)
  strip(mid-half,mid+half,(t,side)=>[center(t)+offset+side*pillar(t),entrance.z-t]);
 c.restore();
}
export class MapRaster{
 constructor(canvas,doc,square=false){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.square=square;this.cache=doc.createElement('canvas');this.cache.width=this.cache.height=256;this.bg=this.cache.getContext('2d');this.frames=0;this.terrainPaints=0;this.hits=[]}
 draw(body,economy,origin,range,player,heading,cave=false){const c=this.ctx,b=this.bg,rasterRange=Math.max(1,Math.round(range*2)/2),step=8*rasterRange/114,gx=Math.round(origin.x/step),gz=Math.round(origin.z/step),key=body.id+':'+cave+':'+!!terrain.field+':'+rasterRange+':'+gx+':'+gz;
 if(key!==this.key){this.key=key;this.center={x:gx*step,z:gz*step};this.rasterRange=rasterRange;this.terrainPaints++;if(cave)paintCave(b,body,this.center,rasterRange);else for(let z=0;z<32;z++)for(let x=0;x<32;x++){const wx=this.center.x+(x*8-128)*rasterRange/114,wz=this.center.z+(z*8-128)*rasterRange/114;b.fillStyle=body.name==='Earth'?earthBiome(wx,wz).color:surfacePalette(body).ground;if(terrain.field?.wet&&height(wx,wz,terrain.field)<SEA)b.fillStyle=terrain.field.methane?'#376c71':'#3495db';b.fillRect(x*8,z*8,8,8);if(body.volcanic){const hot=minimapLava(wx,wz,body.volcanic,8*rasterRange/114);if(hot>.03){b.fillStyle=new T.Color(surfacePalette(body).ground).lerp(new T.Color('#ff5b12'),Math.min(1,hot*2)).getStyle();b.fillRect(x*8,z*8,8,8);}}if(!body.volcanic&&((gx+x)*7+(gz+z)*11)%5===0){b.fillStyle='#122d2418';b.fillRect(x*8+2,z*8+2,3,3)}}}
 if(!cave){
 const geometryX=Math.round(origin.x/512)*512,geometryZ=Math.round(origin.z/512)*512,geometryRange=Math.ceil(range/256)*256+512,geometryKey=[body.id,geometryX,geometryZ,geometryRange,economy?.placementRevision||0,economy?.placements?.length||0,economy?.villages?.size||0,economy?.residentVillages?.size||0,economy?.removedVillageBlocks?.size||0].join(':');if(geometryKey!==this.geometryKey){this.geometryKey=geometryKey;this.structures=mapStructures(body,economy,{x:geometryX,z:geometryZ},geometryRange);this.structureBuilds=(this.structureBuilds||0)+1}
 }
 this.frames++;this.hits=[];c.setTransform(this.canvas.width/256,0,0,this.canvas.height/256,0,0);c.clearRect(0,0,256,256);c.save();c.beginPath();if(this.square)c.rect(14,14,228,228);else c.arc(128,128,114,0,7);c.clip();const zoom=this.rasterRange/range,dx=128+(this.center.x-origin.x)*114/range-128*zoom,dz=128+(this.center.z-origin.z)*114/range-128*zoom;c.drawImage(this.cache,dx,dz,256*zoom,256*zoom);
 if(!cave){
 this.drawStructures(body,origin,range);
 const markers=minimapMarkers(body,economy,origin),paint=marker=>{const point=this.square?squareMapPoint(marker.x,marker.z,origin,range):mapPoint(marker.x,marker.z,origin,range,114);if(marker.kind!=='launch'){if(this.square?point.outside:point.edge)return;if(this.square){point.x=point.rawX;point.y=point.rawY}}icon(c,marker.kind,point.x,point.y,marker.kind==='launch'?18:15);this.hits.push({...marker,screenX:point.x,screenY:point.y});if(point.edge&&marker.kind==='launch'){c.save();c.translate(point.x,point.y);c.rotate(point.angle);c.fillStyle='#9fe9ff';c.beginPath();c.moveTo(11,0);c.lineTo(4,-5);c.lineTo(4,5);c.closePath();c.fill();c.restore()}};
 markers.filter(m=>m.kind==='biome').forEach(paint);markers.filter(m=>m.kind!=='biome'&&m.kind!=='launch').forEach(paint);markers.filter(m=>m.kind==='launch').forEach(paint);
 }
 const position=this.square?squareMapPoint(player.x,player.z,origin,range):{x:128,y:128},forward=new T.Vector3(0,0,-1).applyQuaternion(heading),angle=Math.atan2(forward.x,-forward.z);c.save();c.translate(position.x,position.y);c.rotate(angle);c.beginPath();c.moveTo(0,-13);c.lineTo(9,10);c.lineTo(0,5);c.lineTo(-9,10);c.closePath();c.fillStyle='#42c7ff';c.strokeStyle='#f2fdff';c.lineWidth=2.5;c.fill();c.stroke();c.restore();
 if(cave&&!this.square){
  c.font='bold 22px "Fredoka One", sans-serif';c.textAlign='center';
  c.strokeStyle='#15202b';c.lineWidth=5;c.strokeText('Cave',128,210);
  c.fillStyle='#fff';c.fillText('Cave',128,210);
 }
 c.restore();c.beginPath();if(this.square)c.rect(12,12,232,232);else c.arc(128,128,116,0,7);c.strokeStyle='#68cdff';c.lineWidth=4;c.stroke()}
 drawStructures(body,origin,range){const c=this.ctx,scale=114/range;c.save();c.translate(128,128);c.scale(scale,scale);c.translate(-origin.x,-origin.z);c.strokeStyle='#777a70';c.lineWidth=3;c.lineJoin='round';for(const route of roadRoutes(body)){c.beginPath();route.forEach((p,i)=>i?c.lineTo(p.x,p.z):c.moveTo(p.x,p.z));c.stroke()}const roof=(x,z,hx,hz,color)=>{c.fillStyle=color;c.fillRect(x-hx,z-hz,hx*2,hz*2);c.strokeStyle='#243544';c.lineWidth=.6/scale;c.strokeRect(x-hx,z-hz,hx*2,hz*2)};c.fillStyle='#9aabb5';c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();if(terrain.field){
  if(terrain.field.earth){
   for(const [x,z,w,d] of [[-14,-42,8.5,7],[-28,-38,4,6],[0,-45,4.5,4],[26,-37,11,5.5],[-42,-16,2,2],[-47,-40,4,3.5],[-28,-9,4,3.5],[33,14,4,3.5]])roof(x,z,w,d,'#4572c4')
  }else{roof(-26,-21,11,7,'#4572c4');roof(-38,3,4,3.5,'#acbacb')}
 }else if(body.proto){c.restore();return;}else if(body.name==='Earth'){roof(CRAFT_LAYOUT.x,CRAFT_LAYOUT.z,CRAFT_LAYOUT.halfX,CRAFT_LAYOUT.halfZ,'#b66f53');roof(TRADE_LAYOUT.x,TRADE_LAYOUT.z,TRADE_LAYOUT.halfX,TRADE_LAYOUT.halfZ,'#6e99ae');roof(-32,-15,2,2,'#b3c9ce')}else{const site=baseSite(body);if(site)roof(site.x,site.z,site.halfX,site.halfZ,'#9aa6b4')}for(const p of this.structures||[]){if(Math.abs(p.x-origin.x)>range+1||Math.abs(p.z-origin.z)>range+1)continue;c.fillStyle=p.color;const size=Math.max(1,.5/scale);c.fillRect(p.x-.5,p.z-.5,size,size)}c.restore()}
}
export class SurfaceMinimap{
 constructor({surface,crew,flight,economy,doc=document,storage=globalThis.localStorage}){Object.assign(this,{surface,crew,flight,economy,doc,storage});this.shown=true;this.menuOrigin={x:0,z:0};this.menuRange=this.menuZoomTarget=MAP_CHUNK_SIZE/2;this.menuFollow=false;this.hudMotion=0;this.infoClock=1;this.layoutClock=1;this.forceLayout=true;try{this.shown=storage.getItem('tzg-minimap-open')!=='false'}catch{}
 const button=doc.createElement('button');button.id='minimapToggle';button.type='button';button.title='Show / hide minimap';button.setAttribute('aria-label','Toggle minimap');button.setAttribute('aria-expanded',String(this.shown));button.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15 7-2 7-5 3 2-7Z" fill="currentColor"/></svg>';(doc.getElementById('dailyRewardsOpen')||doc.getElementById('chatToggle'))?.after(button);this.button=button;button.onclick=()=>{this.shown=!this.shown;if(!this.shown)this.closeMenu();try{storage.setItem('tzg-minimap-open',String(this.shown))}catch{}button.setAttribute('aria-expanded',String(this.shown));this.update(0)};
 const panel=doc.createElement('aside');panel.id='surfaceMinimap';panel.setAttribute('aria-label','Planet minimap');panel.innerHTML='<div class="minimapDisk"><button id="minimapOpen" type="button" title="Open planet map" aria-label="Open planet map" aria-controls="planetMapMenu" aria-expanded="false"><canvas id="minimapCanvas" width="256" height="256" aria-label="North-up minimap"></canvas></button><b class="mapNorth">N</b><b class="mapEast">E</b><b class="mapSouth">S</b><b class="mapWest">W</b></div><button id="minimapHelp" type="button" aria-label="Minimap icon guide" title="Map icons and tips">?</button>';doc.body.append(panel);this.panel=panel;this.canvas=doc.getElementById('minimapCanvas');this.hudView=new MapRaster(this.canvas,doc);this.openButton=doc.getElementById('minimapOpen');this.openButton.onclick=()=>this.toggleMenu();this.helpButton=doc.getElementById('minimapHelp');this.helpButton.setAttribute('aria-controls','planetMapMenu');this.helpButton.setAttribute('aria-expanded','false');this.helpButton.onclick=()=>{if(this.menu.hidden)this.showMenu(true);else this.closeMenu()};this.helpButton.remove();
 const menu=doc.createElement('section');menu.id='planetMapMenu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','false');menu.setAttribute('aria-labelledby','planetMapTitle');menu.innerHTML='<header><h2 id="planetMapTitle">Planet Map</h2><button id="planetMapClose" type="button" aria-label="Close planet map">X</button></header><div class="mapViewport"><div class="mapSquare"><canvas id="planetMapCanvas" width="512" height="512" tabindex="0" aria-label="Drag the square map to pan"></canvas><b class="mapNorth">N</b><b class="mapEast">E</b><b class="mapSouth">S</b><b class="mapWest">W</b></div><div class="mapZoomControls" aria-label="Map zoom"><button id="minimapZoomIn" type="button" aria-label="Zoom in">+</button><button id="minimapZoomOut" type="button" aria-label="Zoom out">−</button></div></div><div class="mapNavigationTools"><button id="minimapFollow" type="button" aria-pressed="false">Lock To Navigation</button><span id="minimapMapScale">96 × 96 m</span></div><p class="mapPanHint">Drag to pan · Use + / − to zoom</p><p id="minimapSelection" aria-live="polite">Tap a place to see its name.</p><div class="minimapInfo"><img id="minimapPreview" alt="Planet surface"><strong id="minimapBody"></strong><small id="minimapType"></small><span id="minimapXYZ"></span><span id="minimapAltitude"></span><span id="minimapBiome"></span><span id="minimapStation"></span></div><details id="minimapTips"><summary>Map icons &amp; tips</summary><div class="minimapLegend"></div><p>The blue arrow shows your heading. The Center Station edge arrow points back to the Launch Pad. Lock To Navigation follows the blue player arrow. Dragging unlocks the map. Use + / − to zoom. Other controls stay available.</p></details>';doc.body.append(menu);this.menu=menu;this.menuCanvas=doc.getElementById('planetMapCanvas');this.menuView=new MapRaster(this.menuCanvas,doc,true);const descriptions={trade:'Sell minerals',craft:'Craft tools and blocks',launch:'Center Station',tower:'Launch tower',biome:'Biome area'};
 for(const [kind,name]of legend){const item=doc.createElement('span'),canvas=doc.createElement('canvas'),label=doc.createElement('span');canvas.width=canvas.height=32;const c=canvas.getContext('2d');icon(c,kind,16,18,20);label.textContent=name;const small=doc.createElement('small');small.textContent=descriptions[kind];label.append(small);item.append(canvas,label);menu.querySelector('.minimapLegend').append(item)}
 doc.getElementById('minimapZoomIn').onclick=()=>this.zoomMenu(1/1.25);doc.getElementById('minimapZoomOut').onclick=()=>this.zoomMenu(1.25);doc.getElementById('minimapFollow').onclick=()=>this.setFollow(!this.menuFollow);doc.getElementById('planetMapClose').onclick=()=>this.closeMenu();menu.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.closeMenu()}};this.bindPan();this.update(0)}
 position(){return this.crew.onFoot?this.crew.pos:this.surface.pos}
 toggleMenu(){if(!menuVisible(this.menu))this.showMenu();else this.closeMenu()}
 showMenu(tips=false){if(!this.surface.active||!this.surface.body?.solid)return;if(this.menu.hidden){const p=this.position();this.menuOrigin={x:p.x,z:p.z};this.menuBody=this.surface.body.id;this.menu.scrollTop=0;if(!tips)this.doc.getElementById('minimapTips').removeAttribute('open');this.doc.getElementById('minimapSelection').textContent=this.mapCave?'Cave · Gold squares mark elevators.':'Tap a place to see its name.'}showMenu(this.menu);this.openButton.setAttribute('aria-expanded','true');this.helpButton.setAttribute('aria-expanded','true');if(tips)this.doc.getElementById('minimapTips').setAttribute('open','');this.infoClock=1;this.forceLayout=true;this.update(0);if(tips)this.doc.getElementById('minimapTips').scrollIntoView?.({block:'nearest'})}
 closeMenu(){if(this.menu)hideMenu(this.menu);if(this.panDrag&&this.menuCanvas?.hasPointerCapture?.(this.panDrag.id))this.menuCanvas.releasePointerCapture?.(this.panDrag.id);this.panDrag=null;this.openButton?.setAttribute('aria-expanded','false');this.helpButton?.setAttribute('aria-expanded','false')}
 setFollow(value){this.menuFollow=!!value;this.doc.getElementById('minimapFollow').setAttribute('aria-pressed',String(this.menuFollow));if(this.menuFollow){const p=this.position();this.menuOrigin={x:p.x,z:p.z}}this.drawMenu()}
 zoomMenu(factor){if(this.panDrag&&this.menuCanvas.hasPointerCapture?.(this.panDrag.id))this.menuCanvas.releasePointerCapture?.(this.panDrag.id);this.panDrag=null;this.menuZoomTarget=T.MathUtils.clamp(this.menuZoomTarget*factor,MAP_ZOOM_MIN,MAP_ZOOM_MAX);this.doc.getElementById('minimapZoomIn').disabled=this.menuZoomTarget<=MAP_ZOOM_MIN;this.doc.getElementById('minimapZoomOut').disabled=this.menuZoomTarget>=MAP_ZOOM_MAX;this.drawMenu()}
 bindPan(){const canvas=this.menuCanvas;canvas.style.touchAction='none';canvas.onpointerdown=e=>{if(e.button>0||this.panDrag)return;e.preventDefault();e.stopPropagation();const rect=canvas.getBoundingClientRect();this.panDrag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:{...this.menuOrigin},width:rect.width,height:rect.height,range:this.menuRange,moved:0};canvas.setPointerCapture?.(e.pointerId)};canvas.onpointermove=e=>{const drag=this.panDrag;if(!drag||drag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved=Math.max(drag.moved,Math.hypot(dx,dy));if(drag.moved>3&&this.menuFollow)this.setFollow(false);this.menuOrigin=panMapOrigin(drag.origin,dx,dy,drag.width,drag.height,drag.range);this.drawMenu()};const release=e=>{const drag=this.panDrag;if(!drag||drag.id!==e.pointerId)return;if(e.type!=='pointercancel'&&drag.moved<5){const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*256,y=(e.clientY-rect.top)/rect.height*256,hit=this.menuView.hits.find(m=>Math.hypot(m.screenX-x,m.screenY-y)<15);if(hit){const p=this.position();this.doc.getElementById('minimapSelection').textContent=hit.name+' · '+Math.round(Math.hypot(hit.x-p.x,hit.z-p.z))+' m'}}this.panDrag=null;if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture?.(e.pointerId)};canvas.onpointerup=canvas.onpointercancel=release;canvas.onlostpointercapture=()=>{this.panDrag=null}}
 update(dt){const s=this.surface,active=s.active&&s.body?.solid;this.button.disabled=!active;this.button.hidden=!active;const visible=!!(active&&this.shown);if(this.hudVisible!==visible){this.hudVisible=visible;if(visible)showMenu(this.panel,'x');else hideMenu(this.panel,'x')}if(!active||!this.shown){this.closeMenu();return}const p=this.position();if(this.menuBody!==s.body.id&&!this.menu.hidden){this.menuOrigin={x:p.x,z:p.z};this.menuBody=s.body.id}if(this.hudBody!==s.body.id){this.hudBody=s.body.id;this.lastHudPosition={x:p.x,y:p.y,z:p.z};this.hudMotion=0;this.range=undefined}if(dt>0){const previous=this.lastHudPosition;this.hudMotion=Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)/dt;this.lastHudPosition={x:p.x,y:p.y,z:p.z}}const target=hudRangeTarget(s,this.crew,this.hudMotion);this.range=this.range===undefined?target:this.range+(target-this.range)*(1-Math.exp(-Math.max(0,dt)*2.5));this.menuRange+=(this.menuZoomTarget-this.menuRange)*(1-Math.exp(-Math.max(0,dt)*12));if(this.menuFollow&&!this.panDrag)this.menuOrigin={x:p.x,z:p.z};
 const cave=caveMapActive(this.crew);
 this.paintClock=(this.paintClock||0)+dt;
 if(!dt||this.paintClock>=1/20||this.mapCave!==cave||this.paintBody!==s.body){
  this.paintClock=0;this.paintBody=s.body;
  if(this.mapCave!==cave){
   this.mapCave=cave;this.infoClock=1;
   this.doc.getElementById('planetMapTitle').textContent=cave?'Cave Map':'Planet Map';
   if(!this.menu.hidden)this.menuOrigin={x:p.x,z:p.z};
   this.doc.getElementById('minimapSelection').textContent=cave?'Cave · Gold squares mark elevators.':'Tap a place to see its name.';
  }
  this.hudView.draw(s.body,this.economy,p,cave?48:this.range,p,this.crew.onFoot?this.crew.quaternion():this.flight.q,cave);
  if(!this.menu.hidden)this.drawMenu();
 }
 this.infoClock+=dt;this.layoutClock+=dt;const setting=this.doc.getElementById('minimapMenuSize'),layoutKey=[globalThis.innerWidth,globalThis.innerHeight,setting?.value,this.doc.getElementById('shipRightSize')?.value,this.doc.getElementById('jumpSize')?.value,s.phase,this.crew.onFoot].join(':');if(this.forceLayout||layoutKey!==this.layoutKey||this.layoutClock>.15){this.layoutKey=layoutKey;this.layout();this.layoutClock=0;this.forceLayout=false}if(this.infoClock>=.1){this.infoClock=0;this.updateInfo(p)}}
 updateInfo(p){const s=this.surface,$=id=>this.doc.getElementById(id);$('minimapBody').textContent=s.body.name;if(this.previewBody!==s.body.id){this.previewBody=s.body.id;$('minimapPreview').src=s.body.texture?'textures/'+s.body.texture:'images/game-icon.webp'}$('minimapType').textContent=s.body.fictional?'Simulated Planet':s.body.type==='MOON'?'Moon':'Planet';$('minimapXYZ').textContent='X: '+Math.round(p.x)+'  Y: '+Math.round(p.y)+'  Z: '+Math.round(p.z);$('minimapAltitude').textContent='Altitude: '+Math.round(signedAltitude(s,this.crew))+' m';$('minimapBiome').textContent='Biome: '+(this.mapCave?'Cave':s.body.name==='Earth'?earthBiome(p.x,p.z).name:'Offworld');$('minimapStation').textContent=this.mapCave?'Cave · Elevator marked in gold':'Center Station: '+Math.round(Math.hypot(p.x,p.z))+' m'}
 drawMenu(){if(this.menu.hidden||!this.surface.body?.solid)return;this.doc.getElementById('minimapMapScale').textContent=Math.round(this.menuRange*2)+' × '+Math.round(this.menuRange*2)+' m';this.menuView.draw(this.surface.body,this.economy,this.menuOrigin,this.menuRange,this.position(),this.crew.onFoot?this.crew.quaternion():this.flight.q,caveMapActive(this.crew))}
 layout(){const read=node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}},visible=id=>{const node=this.doc.getElementById(id);return node&&!node.hidden&&!node.closest('[hidden]')?node:null},nav=this.doc.querySelector('#gameTop nav')?.getBoundingClientRect(),obstacles=['guestIndicator','guestPrompt','guestBanner','guestReminder','guestNudge'].map(visible).filter(Boolean).map(read);for(const id of ['flightRight','surfacePanel','walkJump','walkTouch']){const node=visible(id);if(node)obstacles.push({...read(node),reserved:true})}const setting=this.doc.getElementById('minimapMenuSize'),scale=(Number(setting?.value)||80)/100,vw=globalThis.innerWidth||1280,vh=globalThis.innerHeight||720,placement=minimapPlacement(nav,obstacles,{width:vw,height:vh},scale);this.panel.style.top=placement.top+'px';this.panel.style.right=placement.right+'px';this.panel.style.setProperty('--minimap-effective-scale',String(placement.scale));const menuScale=Math.min(scale,(vw-24)/Math.min(360,vw-24));this.menu.style.setProperty('--map-window-scale',String(menuScale));this.menu.style.maxHeight=Math.floor((vh-24)/menuScale)+'px'}
}
