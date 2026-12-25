export function notifications(node,sfx){
 const label=node.querySelector('span'),bar=node.querySelector('i');
 let timer,current='',sound,sequence=0,shown=false,lastCue='',lastAt=-Infinity;
 // Only measure when a notice is shown or a visible HUD row changes size.
 const doc=node.ownerDocument;
 const anchors=['bodyReadout'].map(id=>doc?.getElementById(id)).filter(Boolean);
 function position(){
  let bottom=0;
  for(const anchor of anchors){
   const rect=anchor.getBoundingClientRect();
   if(rect.height&&doc.defaultView?.getComputedStyle?.(anchor)?.visibility!=='hidden')bottom=Math.max(bottom,rect.bottom);
  }
  node.style?.setProperty('--notice-y',Math.ceil(bottom+5)+'px');
 }
 if(doc&&typeof ResizeObserver!=='undefined'){
  const refresh=()=>{if(shown)position()};
  const observer=new ResizeObserver(refresh);
  for(const anchor of anchors)observer.observe(anchor);
  doc.defaultView?.addEventListener('resize',refresh);
 }
 function hide(){
  clearTimeout(timer);sequence++;
  sound?.source.stop();sound=null;
  node.classList.remove('visible');shown=false;current='';
 }
 function play(cue,force=false){
  if(!force&&lastCue===cue&&performance.now()-lastAt<750)return;
  lastCue=cue;lastAt=performance.now();
  const id=sequence;
  sfx.start(cue,false,sfx.volume,()=>id===sequence).then(node=>{if(id===sequence)sound=node;else node?.source.stop()});
 }
 function damage(critical=false){
  show(critical?'Warning: Critical Ship Durability':'Your ship is taking thermal damage!',true,true);
 }
 function show(text,warning=false,hit=false){
  if(!text||current===text)return;
  const replacing=shown||!!current;
  hide();current=text;
  const id=sequence;
  const enter=()=>{
   if(sequence!==id)return;
   shown=true;label.textContent=text;position();
   node.classList.toggle('warning',warning);
   node.classList.add('visible');
   bar.getAnimations?.().forEach(a=>a.cancel());
   bar.animate?.([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:3000,delay:200,fill:'both'});
   play(warning?'notificationWarning':'notification',hit);
   timer=setTimeout(hide,3200);
  };
  if(replacing&&!hit)timer=setTimeout(enter,200);else enter();
 }
 return {show,hide,damage};
}

export function durabilityHUD(row,notice){
 const text=row.querySelector('span'),fill=row.querySelector('b');
 const edge=row.ownerDocument?.getElementById('damageEdge');
 let hp,gas=false,hot=false,damageWarned=false,pulse;
 function hit(rest=0){
  pulse?.cancel();
  pulse=edge?.animate?.([{opacity:rest},{opacity:1,offset:.15},{opacity:1,offset:.48},{opacity:rest}],{duration:1100,easing:'ease-out'});
 }
 return (pilot,aboard)=>{
  row.hidden=!(Number.isFinite(pilot?.durability)&&pilot.durability>0)||!aboard||!!pilot.loss;
  const critical=!row.hidden&&pilot.durability<=20;
  edge?.classList?.toggle('critical',critical);
  if(row.hidden||hp<=20&&!critical)pulse?.cancel();
  if(!(Number.isFinite(pilot?.durability)&&pilot.durability>0)||pilot.loss){
   if(hot&&hp>0&&pilot?.loss?.reason==='Thermal Damage')hit();
   if(gas||hot||pilot?.loss||pilot?.durability===0)notice.hide();
   text.classList?.remove('critical');
   gas=false;hot=false;damageWarned=false;hp=undefined;return;
  }
  const next=pilot.durability;
  if(next<hp&&aboard)hit(critical ? .3 :0);
  if(next!==hp){
   text.textContent=next+'%';
   text.classList?.toggle('critical',next<=20);
   fill.style.transform='scaleX('+next/100+')';
   fill.style.backgroundColor=next<=20?'#ee3544':next<=40?'#ff8927':next<=65?'#f5cc24':'#5ec739';
  }
  if(pilot.gas){
   if(next<hp||!gas||next<=20&&hp>20){
    const message=next<=20?'Warning: Critical durability from gas giant pressure!':
     next<hp?'Gas giant pressure is damaging your ship!':'Warning: Gas giant pressure increases near the core';
    notice.show(message,true,next<hp);
   }
   damageWarned=false;
  }
  else if(gas&&!pilot.heat)notice.hide();
  else if(!pilot.heat&&hot){notice.show('You have exited the Heat Zone');damageWarned=false}
  else if(pilot.heat&&next<=20&&(hp===undefined||hp>20))notice.show('Warning: Critical Ship Durability',true,next<hp);
  else if(pilot.heat&&!hot&&!(next<hp))notice.show('Warning: Entering Heat Zone',true);
  else if(pilot.heat&&next<hp&&!damageWarned&&next>20){
   notice.show('Your ship is taking thermal damage!',true,true);damageWarned=true;
  }
  else if(next<hp){
   notice.damage(next<=20);
  }
  hp=next;gas=!!pilot.gas;hot=pilot.heat;
 };
}
