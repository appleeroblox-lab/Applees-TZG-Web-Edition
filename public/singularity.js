const messages={
 en:['Singularity 1.0 Is Scanning...','Tip: ','Discover new star systems with the Universe Map.','Use boost to reach your destination faster.','Complete achievements for extra rewards.','Claim your daily rewards for FP and RC.','Explore planets to find unique environments.','Invite friends to explore the universe together.','Report suspicious players to help keep play fair.','Singularity helps protect the game from cheating.','Warning','Inappropriate language or harassment','Repeated messages','Invalid FP or RC change','You have been signed out.','Close','Invalid game state'],
 my:['Singularity 1.0 စစ်ဆေးနေသည်…','အကြံပြုချက် - ','စကြဝဠာမြေပုံမှာ ကြယ်စနစ်အသစ်တွေ ရှာပါ။','မြန်မြန်ရောက်ဖို့ အရှိန်မြှင့်ပါ။','ဆုတွေပိုရဖို့ အောင်မြင်မှုတွေ ပြီးမြောက်အောင်လုပ်ပါ။','FP နဲ့ RC ရဖို့ နေ့စဉ်ဆုတွေ ယူပါ။','ဂြိုဟ်တွေမှာ ထူးခြားတဲ့ ပတ်ဝန်းကျင်တွေ ရှာပါ။','စကြဝဠာကို အတူလေ့လာဖို့ သူငယ်ချင်းတွေကို ဖိတ်ပါ။','မျှတစွာကစားနိုင်ဖို့ သံသယရှိတဲ့ ကစားသမားကို တိုင်ကြားပါ။','Singularity က ဂိမ်းထဲမှာ လိမ်လည်မှုတွေကို ကာကွယ်ပေးပါတယ်။','သတိပေးချက်','မသင့်တော်သောစကား သို့မဟုတ် နှောင့်ယှက်မှု','စာထပ်ခါထပ်ခါ ပို့ခြင်း','FP သို့မဟုတ် RC ပြောင်းလဲမှု မမှန်ပါ','အကောင့်မှ ထွက်လိုက်ပါပြီ။','ပိတ်ရန်','ဂိမ်းဒေတာ မမှန်ပါ'],
 fr:['Analyse Singularity 1.0…','Astuce : ','Découvrez des systèmes stellaires sur la carte de l’univers.','Utilisez le boost pour arriver plus vite.','Débloquez des succès pour gagner des récompenses.','Récupérez vos récompenses quotidiennes en FP et RC.','Explorez les planètes et leurs environnements uniques.','Invitez vos amis à explorer l’univers ensemble.','Signalez les joueurs suspects pour un jeu équitable.','Singularity protège le jeu contre la triche.','Avertissement','Propos inappropriés ou harcèlement','Messages répétés','Modification de FP ou RC invalide','Vous avez été déconnecté.','Fermer','État de jeu invalide'],
 ja:['Singularity 1.0 スキャン中…','ヒント：','宇宙マップで新しい恒星系を探そう。','ブーストで目的地に早く着こう。','実績を達成して追加報酬を獲得しよう。','毎日の報酬でFPとRCを受け取ろう。','惑星を探索して独特の環境を見つけよう。','友達を誘って一緒に宇宙を探検しよう。','公平に遊べるよう、不審なプレイヤーを報告しよう。','Singularityが不正行為からゲームを守ります。','警告','不適切な発言または嫌がらせ','メッセージの連投','FPまたはRCの不正な変更','サインアウトしました。','閉じる','無効なゲーム状態'],
 th:['Singularity 1.0 กำลังตรวจสอบ…','เคล็ดลับ: ','ใช้แผนที่จักรวาลเพื่อค้นหาระบบดาวใหม่','ใช้บูสต์เพื่อถึงจุดหมายเร็วขึ้น','ทำภารกิจความสำเร็จเพื่อรับรางวัลเพิ่ม','รับรางวัลประจำวันเพื่อสะสม FP และ RC','สำรวจดาวเคราะห์เพื่อพบสภาพแวดล้อมที่ไม่เหมือนใคร','ชวนเพื่อนมาสำรวจจักรวาลด้วยกัน','รายงานผู้เล่นที่น่าสงสัยเพื่อให้เกมยุติธรรม','Singularity ช่วยป้องกันการโกงเกม','คำเตือน','ภาษาไม่เหมาะสมหรือการคุกคาม','ส่งข้อความซ้ำ','การเปลี่ยน FP หรือ RC ไม่ถูกต้อง','ออกจากระบบแล้ว','ปิด','สถานะเกมไม่ถูกต้อง']
};
function strings(){
 try{return messages[localStorage.getItem('tzg-language-v1')]||messages.en}catch{return messages.en}
}
export function installScanner(){
 const boot=document.getElementById('boot'),row=boot.querySelector('.bootProgressRow'),bar=document.getElementById('sourceProgress');
 const panel=document.createElement('div');
 panel.className='sgPanel';panel.translate=false;
 panel.innerHTML='<span class="sgPercent"></span><span class="sgScan"><img src="images/singularity.png" alt=""><span></span></span><div class="sgTip"></div>';
 row.append(panel);
 const tip=panel.lastElementChild;
 let timer,last=-1;
 function rotate(){
  const t=strings();
  const n=Math.floor(Math.random()*(last<0?8:7));
  last=n>=last&&last>=0?n+1:n;
  tip.textContent=t[1]+t[last+2];
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   tip.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.92},{opacity:0}],5000);
 }
 function update(){
  panel.firstElementChild.textContent=Math.round(Math.max(0,Math.min(100,parseFloat(bar.style.width)||0)))+'%';
  if(boot.hidden||boot.classList.contains('hidden')||document.hidden){clearInterval(timer);timer=null;return}
  panel.querySelector('.sgScan span').textContent=strings()[0];
  if(!timer){rotate();timer=setInterval(rotate,5000)}
 }
 const observer=new MutationObserver(update);
 observer.observe(bar,{attributes:true,attributeFilter:['style']});
 observer.observe(boot,{attributes:true,attributeFilter:['class','hidden']});
 document.addEventListener('visibilitychange',update);update();
}
export function validateSnapshot(state,id){
 if(!state||state.user_id!==id||!Array.isArray(state.inventory)||
   ![state.fp,state.rc,state.revision].every(n=>Number.isSafeInteger(n)&&n>=0)||
   state.fp>1e12||state.rc>1e12||state.inventory.some(item=>!item||typeof item.type!=='string'||typeof item.body!=='string'||!Number.isSafeInteger(item.qty)||item.qty<1))
  throw Error('Singularity: invalid account snapshot. Reload to sync.');
}
const seen=new Set();
export function checkResponse(account,data){
 const event=data?.singularity;
 if(!event)return data;
 const t=strings(),reason=t[({chat:11,spam:12,currency:13,state:16})[event.reason]||16];
 if(!seen.has(event.id)){
  seen.add(event.id);
  const dialog=document.createElement('dialog');
  dialog.className='sgWarning';dialog.translate=false;
  const title=document.createElement('strong'),body=document.createElement('p'),button=document.createElement('button');
  dialog.setAttribute('role','alertdialog');
  dialog.setAttribute('aria-label','Singularity 1.0 · '+t[10]+' '+event.count+'/3');
  const head=document.createElement('div'),panel=document.createElement('div');
  head.className='sgHead';panel.className='sgReason';
  head.innerHTML='<img src="./images/singularity.png" alt="">Singularity 1.0';
  if(event.count<3){
   const close=document.createElement('button');
   close.className='sgX';close.setAttribute('aria-label',t[15]);
   close.onclick=()=>dialog.close();head.append(close);
  }
  const marks=document.createElement('div');
  marks.className='sgMarks';marks.setAttribute('aria-hidden','true');
  for(let i=1;i<=3;i++)marks.append(document.createElement(i<=event.count?'b':'i'));
  title.textContent=t[10]+' '+event.count+'/3';
  button.className='sgAction';button.autofocus=true;
  body.id='sgReason-'+event.id;dialog.setAttribute('aria-describedby',body.id);
  body.textContent=reason;button.textContent=t[15];
  panel.append(title,marks,body);dialog.append(head,panel,button);document.body.append(dialog);
  button.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal();
  if(event.count===3){
   account.ready=false;account.cloud?.dispose();account.chat?.stop();account.clearControls?.();
   button.disabled=true;dialog.oncancel=e=>e.preventDefault();
   const finish=async()=>{
    if(!account.guest){
     try{const result=await account.client.auth.signOut({scope:'local'});if(result?.error)throw result.error}
     catch{body.textContent=reason+' · Sign out failed. Retry.';button.textContent='Retry';button.onclick=finish;button.disabled=false;return}
    }
    body.textContent=reason+' · '+t[14];button.disabled=false;button.textContent=t[15];button.onclick=()=>location.reload();
   };
   void finish();
  }
 }
 throw Object.assign(Error(data.filterMessage||reason),{code:'22023',singularity:true});
}

// Reject non-release specifiers before boot builds a dynamic game import.
// Offline fallback uses the existing local import and needs no extra request.
export function checkedGameVersion(manifest){
 if(!manifest)return undefined;
 const version=manifest.fileVersions?.['game.js']??manifest.version;
 if(!['string','number'].includes(typeof version)||!/^\d+(?:\.\d+)*$/.test(String(version))||
   !Array.isArray(manifest.files)||!manifest.files.includes('game.js'))
  throw Error('Singularity: invalid game source manifest.');
 return version;
}

const travelSessions=new WeakMap();
export function endTravel(cover){
 travelSessions.get(cover)?.();
}
export function travelScanner(cover,account){
 endTravel(cover);
 const panel=document.createElement('div');
 panel.className='sgPanel sgTravel';panel.translate=false;
 panel.innerHTML='<span class="sgPercent"></span><span class="sgScan"><img src="./images/singularity.png" alt=""><span></span></span><div class="sgTip"></div>';
 cover.append(panel);
 // Use the current game session only. Never strike a player for stale local data.
 const scan=panel.querySelector('.sgScan span');
 const invalid=account?.ready&&!account.guest&&account.user?.id&&account.loadedId&&account.user.id!==account.loadedId;
 scan.textContent=invalid?'Singularity 1.0 · ⚠':strings()[0];
 if(invalid)account.block?.(true);
 let last=-1;
 function rotate(){
  const t=strings(),n=Math.floor(Math.random()*(last<0?8:7));
  last=n>=last&&last>=0?n+1:n;
  const tip=panel.lastElementChild;
  tip.textContent=t[1]+t[last+2];
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
   tip.animate?.([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.92},{opacity:0}],5000);
 }
 rotate();
 let tick=null;
 const tips=window.setInterval(rotate,5000);
 const set=p=>{panel.firstElementChild.textContent=Math.round(p)+'%'};
 set(0);
 function follow(animation){
  if(!animation?.effect?.getComputedTiming){set(94);return}
  tick=window.setInterval(()=>{
   const progress=animation.effect.getComputedTiming().progress;
   if(progress!=null)set(progress*94);
   if(progress===1)window.clearInterval(tick);
  },80);
 }
 function stop(){
  window.clearInterval(tips);window.clearInterval(tick);panel.remove();travelSessions.delete(cover);
 }
 travelSessions.set(cover,stop);
 return {set,follow,complete(){window.clearInterval(tick);set(100)}};
}
