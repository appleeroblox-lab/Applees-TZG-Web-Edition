import * as T from '../public/vendor/three.module.js';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import fs from 'node:fs';import CSSOM from 'cssom';import {parse as selectors} from 'css-what';
const {document,window}=parseHTML('<html><head></head><body><button id="brand"><span>The Zero Gravity</span></button><section id="debugWindow"><section id="debugExperimental"><div class="debugActions"></div></section></section><button id="dailyRewardsOpen"></button><button id="mapBtn"></button><button id="accountBtn"></button></body></html>');
const storage=new Map();Object.assign(globalThis,{document,window,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},cancelAnimationFrame(){},requestAnimationFrame:fn=>fn.name==='frameTick'?1:fn()});
const chatToggle=document.createElement('button');chatToggle.id='chatToggle';document.body.append(chatToggle);const chat=document.createElement('section');chat.id='globalChat';chat.hidden=true;chat.innerHTML='<div id="chatPanel" hidden><p>Existing real message</p></div>';document.body.append(chat);const more=document.createElement('section');more.id='utilityMenu';more.hidden=true;document.body.append(more);const moreButton=document.createElement('button');moreButton.id='menuBtn';moreButton.onclick=()=>more.hidden=!more.hidden;document.body.append(moreButton);globalThis.tzgPlayerProgress={level:12,level_xp:25,required_xp:100};
const {HomeExperiment,CHARACTER_COLORS,CHARACTER_FACES,compactCurrency,savedCharacterColor}=await import('../public/home-experiment.js');
let current,cleared=0,inventory=0,daily=0;document.getElementById('dailyRewardsOpen').onclick=()=>daily++;
const debug={active:false,root:document.getElementById('debugWindow')},character={body:{material:{color:{set:v=>current=v}}}};
const home=new HomeExperiment({debug,character,economy:{fp:2000,rc:50},account:()=>({profile:{display_name:'Applee',public_id:7}}),clearInputs:()=>cleared++,openInventory:()=>inventory++});
home.transition=async fn=>fn();home.initScene=()=>{};home.frame=()=>{};
assert.equal(CHARACTER_COLORS.length,16);assert.equal(new Set(CHARACTER_COLORS).size,16);assert.equal(home.root.querySelectorAll('[data-color]').length,16);assert.equal(current,CHARACTER_COLORS[0]);
await home.open();assert(home.active,'Home is available without debug authorization');assert(!document.getElementById('debugHomeExperiment'));assert.equal(home.root.querySelector('.homeName').textContent,'Applee');assert.equal(home.root.querySelector('.homeId').textContent,'TZG-Id_7');
assert.equal(home.root.querySelector('.homeNews'),null);assert(home.root.querySelector('.homeAvatar').src);assert.equal(home.root.querySelector('.homeLevel').textContent,'Lv-12');assert.equal(home.root.querySelector('.homeXPTrack i').style.width,'25%');assert.equal(chatToggle.parentElement,home.root.querySelector('.homeTitleActions'));assert.equal(chat.parentElement,document.body);assert(chat.hidden);const chatClose=document.createElement('button');chatClose.id='chatClose';chatClose.onclick=()=>document.getElementById('chatPanel').hidden=true;chat.append(chatClose);document.getElementById('chatPanel').hidden=false;home.openMenu('menuBtn');assert(document.getElementById('chatPanel').hidden);assert(!home.moreMenu.hidden);assert(more.hidden);assert.notEqual(home.moreMenu,more);assert.equal(home.moreMenu.querySelectorAll('#homeMoreHelp').length,1);assert.equal(home.root.querySelector('[data-home=menuBtn]').textContent,'');assert.equal(home.root.querySelector('[data-home=menuBtn] img').getAttribute('src'),'./icons/ui/more.png');const wallet=document.createElement('div');wallet.id='wallet';wallet.innerHTML='<strong id="fpBalance"></strong><strong id="rcBalance"></strong>';document.body.append(wallet);home.dockWallet(true);assert.equal(wallet.parentElement,home.root.querySelector('.homeFunds'));assert.equal(document.getElementById('fpBalance').textContent,'2,000');assert(!document.getElementById('homeMoreHelp').hidden);assert.equal(home.root.querySelector('.homeQuick [data-home="helpBtn"]'),null);
home.openMenu('dailyRewardsOpen');assert(home.moreMenu.hidden,'opening any home menu closes More');assert.equal(daily,1);home.openMenu('inventoryBtn');assert.equal(inventory,1);
home.moreMenu.hidden=false;home.customize(true);assert(home.moreMenu.hidden);assert(home.root.classList.contains('homeIsCustomizing'));assert.deepEqual([...home.modelButtons].map(button=>button.textContent),['Ship','Character']);home.modelButtons[1].click();const pointer=(type,x)=>{const e=new window.Event(type,{bubbles:true,cancelable:true});Object.assign(e,{pointerId:7,button:0,clientX:x,clientY:100});home.host.dispatchEvent(e)};const yaw=home.yaw;
const preview={group:new T.Group()};
preview.group.add(new T.Mesh(new T.SphereGeometry(.6,12,8),new T.MeshBasicMaterial()));
home.preview=preview;
home.camera=new T.PerspectiveCamera(50,1,.1,100);
home.camera.position.z=5;
home.host.getBoundingClientRect=()=>({left:0,top:0,width:200,height:200});
pointer('pointerdown',15);pointer('pointermove',100);pointer('pointerup',100);
assert.equal(home.yaw,yaw,'a drag starting in the background stays ignored');
pointer('pointerdown',100);pointer('pointermove',170);pointer('pointerup',170);
assert(home.yaw>yaw,'a drag starting on the character continues outside its silhouette');
home.preview=null;
home.root.querySelector('[data-category=faces]').click();assert(!home.root.querySelector('.homeFaces').hidden);home.root.querySelector('[data-face=Happy]').click();assert.equal(home.draftFace,'Happy');home.partList.querySelector('[data-part=torso]').click();home.choose(CHARACTER_COLORS[6]);assert.equal(savedCharacterColor(),CHARACTER_COLORS[0],'preview is not saved');home.customize(false);assert.equal(home.draft,CHARACTER_COLORS[0],'cancel discards preview');
home.customize(true);home.choose(CHARACTER_COLORS[8]);home.saveColor();assert.equal(current,CHARACTER_COLORS[8]);assert.equal(JSON.parse(storage.get('tzg-character-parts')).torso,CHARACTER_COLORS[8]);
await home.play();assert(!home.active);assert(home.root.hidden);assert(!document.body.classList.contains('homeExperimentOpen'));assert(cleared>=2);storage.set('tzg-character-color','invalid');assert.equal(savedCharacterColor(),CHARACTER_COLORS[0]);
assert.equal(wallet.parentElement,document.body);assert.equal(chatToggle.parentElement,document.body);assert.equal(chat.parentElement,document.body);assert(chat.hidden);assert(more.hidden);assert(document.getElementById('homeMoreHelp').hidden);
assert.equal(home.root.querySelectorAll('.homeBalance img').length,2);assert(!home.root.querySelector('.homeIdentity .homeBalance'));assert(!home.root.querySelector('.homeIdentity .homeProgress'));assert.equal(home.root.querySelector('[data-home-fp]').textContent,'2,000');assert.equal(home.root.querySelector('.homeXPText').textContent,'25/100 XP');assert.equal(document.getElementById('homeMoreAchievements'),null);assert(home.root.querySelector('.homeQuick [data-home=achievementsBtn]'));assert(home.root.querySelector('.homeQuick [data-home=dailyRewardsOpen]'));assert(home.root.querySelector('.homeFunds .homeBalance'));assert(home.root.querySelector('.homeFunds .homeProgress'));assert(!home.root.querySelector('.homeLinks [data-home=achievementsBtn]'));assert.equal(home.root.querySelector('[data-home=accountBtn]').textContent,'');assert.equal(document.getElementById('brand').parentElement,document.body,'original title returns to gameplay');
document.body.className='referenceHUD homeExperimentOpen';const map=document.createElement('dialog');map.id='mapDialog';map.setAttribute('open','');document.body.append(map);
const html=fs.readFileSync('public/index.html','utf8'),sheets=[...html.matchAll(/href="([^"?]+\.css)(?:\?[^"]*)?"/g)].map(([,p])=>CSSOM.parse(fs.readFileSync('public/'+p,'utf8')));sheets.push(CSSOM.parse(fs.readFileSync('public/home-experiment.css','utf8')));
const score=tokens=>tokens.reduce((n,t)=>n+(t.type==='tag'?1:t.type==='attribute'?(t.name==='id'&&t.action==='equals'?100:10):t.type==='pseudo'?(t.name==='where'?0:Array.isArray(t.data)?Math.max(...t.data.map(score)):10):0),0);
function style(node,property,w,h){let best=[-1,-1,-1],value='',order=0;const visit=rules=>{for(const rule of rules){if(rule.cssRules){if(!rule.media||rule.media.mediaText.split(',').some(part=>[...part.matchAll(/\((max|min)-(width|height):\s*(\d+)px\)/g)].every(([,op,axis,v])=>op==='max'?(axis==='width'?w:h)<=+v:(axis==='width'?w:h)>=+v)))visit(rule.cssRules);continue}if(!rule.selectorText||!rule.style?.getPropertyValue(property))continue;for(const selector of rule.selectorText.split(/,(?![^()]*\))/)){let match=false;try{match=node.matches(selector)}catch{}if(!match)continue;const next=[rule.style.getPropertyPriority(property)==='important'?1:0,Math.max(...selectors(selector).map(score)),order++];if(next.some((n,i)=>n!==best[i]&&next.slice(0,i).every((v,j)=>v===best[j])&&n>best[i])){best=next;value=rule.style.getPropertyValue(property)}}}};sheets.forEach(s=>visit(s.cssRules));return value}
for(const [w,h]of [[844,390],[1280,720],[390,844]]){assert.equal(style(home.root.querySelector('.homeCustomization header'),'position',w,h),'relative');assert.equal(style(home.root.querySelector('.homeCustomClose'),'position',w,h),'fixed');assert.equal(style(home.root.querySelector('.homeLeft'),'overflow',w,h),'visible');assert.equal(style(map,'z-index',w,h),'2000');assert.equal(style(chat,'left',w,h),'auto')}
const title=document.getElementById('brand'),originalTitleParent=title.parentElement,header=document.createElement('header');header.id='gameTop';document.body.append(header);for(const [w,h]of [[844,390],[1280,720],[390,844]]){header.append(title);const gameplayCorner=style(title,'border-radius',w,h);home.root.querySelector('.homeBrand').append(title);assert.equal(style(title,'border-radius',w,h),gameplayCorner,'same gameplay title corners after portaling')}originalTitleParent.append(title);
assert.equal(home.root.querySelector('[data-color]').style.background,CHARACTER_COLORS[0]);
assert.equal(compactCurrency(10560),'10.56k');assert.equal(home.root.querySelectorAll('[data-face]').length,CHARACTER_FACES.length);assert.equal(home.root.querySelector('.homeCustomClose').parentElement,home.root);
console.log('PASS public Home Page, existing menu actions, 16 colors, preview/cancel, device save, gameplay color and Play restoration');

const {CapsuleCharacter}=await import('../public/capsule-character.js');
const capsule=new CapsuleCharacter(),vertex=new T.Vector3();
for(const face of CHARACTER_FACES){
 capsule.setFace(face);
 for(const part of [...capsule.eyes,capsule.mouth]){
  const positions=part.geometry.attributes.position;
  let inset=false,raised=false;
  for(let i=0;i<positions.count;i++){
   vertex.fromBufferAttribute(positions,i).applyMatrix4(part.matrix);
   const cap=Math.max(0,Math.abs(vertex.y-capsule.body.position.y)-.27);
   const radius=Math.hypot(vertex.x,vertex.z,cap);
   inset ||= radius<.34;raised ||= radius>.34;
  }
  assert(inset&&raised,face+' facial geometry intersects the capsule surface');
 }
}
