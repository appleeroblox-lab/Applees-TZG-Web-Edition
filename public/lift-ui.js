const metres=d=>-Math.round(d)+' m';
export function liftUI(clear,request){
 const style=document.createElement('link');
 style.rel='stylesheet';style.href=new URL('./lift.css',import.meta.url);document.head.append(style);
 const prompt=document.createElement('button'),menu=document.createElement('dialog');
 prompt.id='liftPrompt';prompt.hidden=true;
 menu.id='liftPanel';menu.setAttribute('aria-label','Mining Elevator');
 menu.innerHTML='<header><img src="./icons/ui/update-altitude.png" alt="">Mining Elevator<button aria-label="Close"></button></header><section><div><span></span><span></span><span></span></div><article><h3>Destinations</h3><main></main></article></section>';
 document.body.append(prompt,menu);
 const [alt,status,target]=menu.querySelectorAll('span'),list=menu.querySelector('main');
 menu.querySelector('button').onclick=()=>menu.close();
 prompt.onclick=()=>{if(!prompt.hidden&&!menu.open){clear();menu.showModal()}};
 window.addEventListener('keydown',e=>{
  if(e.code!=='KeyE'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,[contenteditable=true]')||prompt.hidden&&!menu.open)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)menu.open?menu.close():prompt.click();
 },true);
 const coarse=matchMedia('(pointer: coarse)');
 let key='',display='';
 return (info)=>{
  if(!info){if(!prompt.hidden)prompt.hidden=true;if(menu.open)menu.close();return}
  const {inside,here,depth,to,moving,levels,ready}=info;
  if(prompt.hidden!==menu.open)prompt.hidden=menu.open;
  const label=inside?'Mining Elevator':here===depth&&!moving?'Elevator here · Walk in':'Call Elevator';
  const hint=coarse.matches?label:'E  ·  '+label;
  if(prompt.textContent!==hint)prompt.textContent=hint;
  const signature=[inside,here,levels.at(-1)].join('/');
  if(signature!==key){
   key=signature;display="";list.replaceChildren();
   menu.querySelector('h3').textContent=inside?'Destinations':'Landing · '+metres(here);
   for(const d of inside?levels:[here]){
    const button=document.createElement('button');
    button.dataset.depth=d;
    button.textContent=inside?(d===0?'Surface · 0 m':metres(d)):'Call to '+metres(d);
    button.onclick=()=>{request(d,!inside);menu.close()};
    list.append(button);
   }
  }
  if(!menu.open)return;
  const state=[signature,Math.round(depth),ready,moving,to].join('/');
  if(display===state)return;
  display=state;
  alt.textContent='Car · '+metres(depth);
  status.textContent=!ready?'Connecting':moving?(to>depth?'Descending':'Ascending'):'Stopped';
  target.textContent='To · '+metres(to);
  for(const b of list.children)b.disabled=moving||!ready||+b.dataset.depth===depth;
 };
}

export function liftAudio(sfx){
 let motor,last;
 return (moving,volume,arrival)=>{
  const ctx=sfx.context;
  const level=sfx.active&&sfx.enabled&&ctx?volume*sfx.volume*sfx.mix.effects:0;
  if(motor&&(!moving||!level)){
   motor.gain.gain.setTargetAtTime(0,ctx.currentTime,.04);
   motor.osc.stop(ctx.currentTime+.2);motor=null;
  }
  if(!level)return;
  function tone(freq,type){
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type=type;osc.frequency.value=freq;gain.gain.value=0;
   osc.connect(gain);gain.connect(sfx.output());osc.start();
   return {osc,gain};
  }
  if(moving){
   motor??=tone(72,'triangle');
   if(last!==level){motor.gain.gain.setTargetAtTime(level*.29,ctx.currentTime,.09);last=level}
  }else last=0;
  if(arrival)for(const [freq,delay] of [[659,0],[988,.14]]){
   const {osc,gain}=tone(freq,'sine'),t=ctx.currentTime+delay;
   gain.gain.setValueAtTime(level*.25,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.55);osc.stop(t+.6);
  }
 };
}
