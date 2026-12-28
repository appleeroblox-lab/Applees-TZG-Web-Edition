export const route=["play","solo","load","leave","lift","panel","down","equip","ore","mine","back","up","trade","shop","sell","workshop","recipes","craft","map","systems","firstSystem","order","nextSystem","close","ship","board","launch","fly","atlas","search","select","target","warp","confirm","arrive","enter","land","leave","lift","panel","down","equip","ore","mine","back","up","ship","board","launch","fly","atlas","search","select","target","warp","confirm","arrive","enter","land","leave","trade","shop","lunar","claim"]
export const rank=i=>i>=18&&i<=23?i+39:i>=24&&i<=62?i-6:i
const words=Object.fromEntries(`play|Choose Play to start your first flight.|ပထမဆုံးခရီး စဖို့ Play ကိုနှိပ်ပါ။
solo|Choose Single Player. Your training starts on Earth.|Single Player ကိုရွေးပါ။ ကမ္ဘာပေါ်မှာ စပါမယ်။
load|Wait for Earth and your ship to load.|ကမ္ဘာနဲ့ ယာဉ် အသင့်ဖြစ်တဲ့အထိ စောင့်ပါ။
leave|Leave your ship to explore on foot.|လမ်းလျှောက်ဖို့ ယာဉ်ထဲက ထွက်ပါ။
lift|Follow the marker to the mining elevator. Walk in from the front.|မြှားအတိုင်း သတ္တုတွင်းဓာတ်လှေကားဆီ သွားပြီး ရှေ့ဘက်က ဝင်ပါ။
panel|Open Mining Elevator inside the cabin.|အထဲမှာ Mining Elevator ကိုနှိပ်ပါ။
down|Choose −50 m. Wait for the cave doors to open.|−50 m ကိုရွေးပြီး ဂူတံခါးပွင့်တဲ့အထိ စောင့်ပါ။
equip|Equip the Pickaxe in slot 1.|အကွက် ၁ က ပေါက်ချွန်းကို ကိုင်ပါ။
ore|Walk out of the elevator toward the marked mineral. Get within 6 m.|ဓာတ်လှေကားကထွက်ပြီး ပြထားတဲ့သတ္တုနား ၆ မီတာအတွင်း ရောက်အောင်သွားပါ။
mine|Aim at the mineral and click repeatedly until it enters your cargo.|သတ္တုကို ချိန်ပြီး အိတ်ထဲရောက်တဲ့အထိ ထပ်နှိပ်ပါ။|Tap the mineral repeatedly until it enters your cargo.
back|Return to the elevator and walk inside.|ဓာတ်လှေကားဆီ ပြန်သွားပြီး အထဲဝင်ပါ။
up|Open Mining Elevator and choose 0 m to return to the surface.|Mining Elevator မှာ 0 m ကိုရွေးပြီး မြေပြင်ကို ပြန်တက်ပါ။
trade|Follow the marker to the front of Earth Trade.|အမှတ်အသားအတိုင်း Earth Trade အရှေ့ကို သွားပါ။
shop|Open Earth Trade to see what your cargo is worth.|သတ္တုတန်ဖိုးကြည့်ဖို့ Earth Trade ကိုဖွင့်ပါ။
sell|Sell your mined cargo for FlightPoints (FP) and RocketCoins (RC).|FP နဲ့ RC ရဖို့ တူးထားတဲ့သတ္တုကို ရောင်းပါ။
workshop|Go to the Crafting Center. Your training kit includes Quartz.|Crafting Center ဆီသွားပါ။ လေ့ကျင့်ဖို့ Quartz ပေးထားပါတယ်။
recipes|Open Craft items to see recipes and required materials.|လိုအပ်တဲ့ပစ္စည်းတွေကြည့်ဖို့ Craft items ကိုဖွင့်ပါ။
craft|Choose Craft on Gray Concrete. One Quartz makes five blocks.|Gray Concrete မှာ Craft ကိုနှိပ်ပါ။ Quartz တစ်ခုနဲ့ ငါးတုံးရပါတယ်။
map|Open Universe Map to see how star systems unlock.|ကြယ်စနစ်တွေ ဖွင့်ပုံကို လေ့လာဖို့ Universe Map ကိုဖွင့်ပါ။
systems|Open the star system list. The Solar System is free.|ကြယ်စနစ်စာရင်းကို ဖွင့်ပါ။ နေအဖွဲ့အစည်းက အခမဲ့ပါ။
firstSystem|Select Proxima Centauri, the first unlock after our Solar System. Viewing is free.|နေအဖွဲ့အစည်းပြီးရင် ပထမဆုံးဖွင့်ရမယ့် Proxima Centauri ကို ရွေးကြည့်ပါ။ ကြည့်ရုံနဲ့ ငွေမကုန်ပါဘူး။
order|Proxima costs 1,000 FP and 250 RC. Open the system list again to see what comes next.|Proxima ဖွင့်ဖို့ 1,000 FP နဲ့ 250 RC လိုပါတယ်။ နောက်တစ်ခုကိုကြည့်ဖို့ စာရင်းပြန်ဖွင့်ပါ။
nextSystem|Select TRAPPIST-1. You can only unlock it after Proxima. Follow the list in order.|TRAPPIST-1 ကိုရွေးကြည့်ပါ။ Proxima ဖွင့်ပြီးမှ ဒါကိုဖွင့်နိုင်ပါတယ်။ စာရင်းအတိုင်း အစဉ်လိုက်ဖွင့်ရပါတယ်။
close|Later, select a locked world and choose Set Target to check the price and confirm an unlock. Close the map now. No purchase needed.|နောက်မှ လော့ခ်ကျနေတဲ့ ဂြိုဟ်ကိုရွေးပြီး Set Target နှိပ်ရင် ဈေးကြည့်ပြီး အတည်ပြုဝယ်နိုင်ပါတယ်။ အခု ဝယ်စရာမလိုပါဘူး။ မြေပုံပိတ်ပါ။
ship|Follow the marker back to your ship.|အမှတ်အသားအတိုင်း ယာဉ်ဆီ ပြန်သွားပါ။
board|Board your ship.|ယာဉ်ထဲ ဝင်ပါ။
launch|Launch from {from}. Wait for liftoff.|{from} ကနေ ထွက်ဖို့ Launch ကိုနှိပ်ပြီး စောင့်ပါ။
fly|Hold Space to climb. Steer with WASD, roll with Q/E and slow with Ctrl. Reach space.|Space နဲ့ အပေါ်တက်ပါ။ WASD နဲ့ကွေ့၊ Q/E နဲ့လှည့်၊ Ctrl နဲ့ အရှိန်လျှော့ပါ။ အာကာသထဲ ထွက်ပါ။|Hold Thrust to climb into space. Steer with the sticks and tap Slower to brake.|Thrust ကိုဖိပြီး အာကာသထဲတက်ပါ။ လက်ကိုင်နဲ့ကွေ့ပြီး Slower နဲ့ အရှိန်လျှော့ပါ။
atlas|Open Universe Map in space.|အာကာသထဲမှာ Universe Map ကိုဖွင့်ပါ။
search|Type {to} in the search bar.|ရှာဖွေရေးအကွက်မှာ {to} လို့ ရိုက်ပါ။
select|Choose {to} from the results.|ရလဒ်ထဲက {to} ကိုရွေးပါ။
target|Choose Set Target. The flight marker now points to {to}.|Set Target ကိုနှိပ်ပါ။ မြှားက {to} ဆီ ညွှန်ပါမယ်။
warp|Boost gives a short burst. Choose Warp for a long jump to {to}.|Boost က ခဏ အရှိန်မြှင့်ပေးပါတယ်။ {to} ဆီ အဝေးခုန်ဖို့ Warp ကိုနှိပ်ပါ။
confirm|Check the destination and fare, then confirm the warp.|ခရီးဆုံးနဲ့ စရိတ်ကို စစ်ပြီး Warp ကိုအတည်ပြုပါ။
arrive|Warping to {to}. Wait for arrival.|{to} ဆီ သွားနေပါတယ်။ ရောက်တဲ့အထိ စောင့်ပါ။
enter|Point at the marker and thrust toward {to} until you enter.|မြှားဆီ ချိန်ပြီး {to} ထဲရောက်တဲ့အထိ အရှိန်တင်ပါ။
descend|Point down and descend below 800 m before landing.|ယာဉ်ဦးကို အောက်စိုက်ပြီး မီတာ ၈၀၀ အောက်အထိ ဆင်းပါ။
land|Slow down over clear ground. Choose Land and wait for touchdown.|နေရာလွတ်ပေါ်မှာ အရှိန်လျှော့ပါ။ Land နှိပ်ပြီး ဆင်းတဲ့အထိ စောင့်ပါ။
lunar|Sell your Moon minerals at Earth Trade to finish training.|ပြီးဆုံးဖို့ လပေါ်ကသတ္တုတွေကို Earth Trade မှာရောင်းပါ။
claim|Claim Reward|ဆုယူမယ်
clear|Move farther from the body to clear the warp limit.|Warp လုပ်နိုင်ဖို့ ဂြိုဟ်ကနေ ထပ်ဝေးအောင်သွားပါ။
call|Call the elevator to this floor, then step inside.|ဓာတ်လှေကားကို ဒီအထပ်ဆီ ခေါ်ပြီး အထဲဝင်ပါ။
dismiss|Close this window to continue.|ဆက်လုပ်ဖို့ ဒီဝင်းဒိုးကို ပိတ်ပါ။
sync|Saving progress. Reconnect if the connection was interrupted.|သိမ်းနေပါတယ်။ လိုင်းပြတ်ရင် ပြန်ချိတ်ပါ။`.split('\n').map(row=>{const [key,...v]=row.split('|');return [key,v]}))
const other=Object.fromEntries(`play|Choisis Jouer pour commencer ton premier vol.|プレイを選んで初飛行を始めよう。|เลือกเล่นเพื่อเริ่มเที่ยวบินแรก
solo|Choisis Solo pour commencer sur Terre.|シングルプレイを選ぼう。地球から出発するよ。|เลือกเล่นคนเดียวเพื่อเริ่มบนโลก
load|Attends le chargement de la Terre et de ton vaisseau.|地球と宇宙船の読み込みを待とう。|รอให้โลกและยานโหลดเสร็จ
leave|Sors du vaisseau pour explorer à pied.|宇宙船から降りて歩こう。|ออกจากยานเพื่อเดินสำรวจ
lift|Suis le repère et entre dans l’ascenseur de la mine par l’avant.|目印をたどり、鉱山のエレベーターに正面から乗ろう。|ตามจุดหมายแล้วเข้าลิฟต์เหมืองทางด้านหน้า
panel|Ouvre le panneau de l’ascenseur dans la cabine.|中でエレベーターの操作パネルを開こう。|เปิดแผงลิฟต์เหมืองในห้องโดยสาร
down|Choisis −50 m et attends l’ouverture des portes.|−50 mを選び、扉が開くまで待とう。|เลือก −50 ม. แล้วรอประตูเปิด
equip|Équipe la pioche dans le premier emplacement.|スロット1のつるはしを装備しよう。|ถือพลั่วขุดแร่ในช่อง 1
ore|Sors de l’ascenseur et approche à moins de 6 m du minerai indiqué.|降りて、印のある鉱石に6 m以内まで近づこう。|ออกจากลิฟต์แล้วเข้าใกล้แร่ที่ทำเครื่องหมายไว้ในระยะ 6 ม.
mine|Vise le minerai et clique plusieurs fois pour le récupérer.|鉱石を狙い、入手するまでクリックしよう。|เล็งแร่แล้วคลิกซ้ำจนเก็บได้|Touche le minerai plusieurs fois pour le récupérer.|鉱石を入手するまでタップしよう。|แตะแร่ซ้ำจนเก็บได้
back|Retourne dans l’ascenseur.|エレベーターに戻って乗ろう。|กลับเข้าไปในลิฟต์
up|Ouvre le panneau et choisis 0 m pour remonter.|操作パネルで0 mを選び、地上に戻ろう。|เปิดแผงลิฟต์แล้วเลือก 0 ม. เพื่อกลับสู่พื้นผิว
trade|Suis le repère jusqu’à l’entrée du comptoir Earth Trade.|目印をたどってEarth Tradeの正面へ行こう。|ตามจุดหมายไปหน้า Earth Trade
shop|Ouvre Earth Trade pour voir la valeur de ta cargaison.|Earth Tradeを開いて積み荷の価値を確認しよう。|เปิด Earth Trade เพื่อดูราคาสินค้า
sell|Vends tes minerais pour gagner des FP et des RC.|鉱石を売ってFPとRCを手に入れよう。|ขายแร่เพื่อรับ FP และ RC
workshop|Va à l’atelier. Du quartz est fourni pour cet exercice.|クラフトセンターへ行こう。練習用の石英があるよ。|ไปที่ศูนย์คราฟต์ มีควอตซ์ให้สำหรับฝึก
recipes|Ouvre le menu de fabrication pour voir les matériaux requis.|クラフトメニューで必要な素材を確認しよう。|เปิดเมนูคราฟต์เพื่อดูวัสดุที่ต้องใช้
craft|Fabrique du béton gris. Un quartz donne cinq blocs.|灰色のコンクリートを作ろう。石英1個で5ブロック作れるよ。|คราฟต์คอนกรีตสีเทา ควอตซ์ 1 ชิ้นให้ 5 บล็อก
map|Ouvre la carte pour découvrir les systèmes.|宇宙マップで星系の解放方法を確認しよう。|เปิดแผนที่เพื่อดูวิธีปลดล็อกระบบดาว
systems|Ouvre la liste des systèmes. Le Système solaire est gratuit.|星系リストを開こう。太陽系は無料だよ。|เปิดรายชื่อระบบดาว ระบบสุริยะเข้าฟรี
firstSystem|Choisis Proxima Centauri, le premier système après le nôtre. Aperçu gratuit.|太陽系の次はプロキシマ・ケンタウリ。無料で選んでみよう。|เลือก Proxima Centauri ระบบแรกถัดจากระบบสุริยะ ดูได้ฟรี
order|Proxima coûte 1 000 FP et 250 RC. Rouvre la liste pour voir la suite.|プロキシマは1,000 FPと250 RC。リストをもう一度開こう。|Proxima ราคา 1,000 FP และ 250 RC เปิดรายชื่ออีกครั้ง
nextSystem|Choisis TRAPPIST-1. Débloque Proxima avant lui, puis suis l’ordre de la liste.|TRAPPIST-1を選ぼう。解放には先にプロキシマが必要。リスト順に進もう。|เลือก TRAPPIST-1 ต้องปลดล็อก Proxima ก่อน แล้วทำตามลำดับรายชื่อ
close|Plus tard, choisis un monde verrouillé puis Définir la cible pour voir le prix et confirmer. Ferme la carte sans achat.|後で未解放の星を選び、目標に設定して価格を見て購入できるよ。今は買わずにマップを閉じよう。|ภายหลังเลือกดาวที่ล็อกแล้วกด Set Target เพื่อดูราคาและยืนยัน ตอนนี้ปิดแผนที่ได้เลย ไม่ต้องซื้อ
ship|Suis le repère jusqu’à ton vaisseau.|目印をたどって宇宙船に戻ろう。|ตามจุดหมายกลับไปที่ยาน
board|Monte dans ton vaisseau.|宇宙船に乗ろう。|ขึ้นยาน
launch|Décolle depuis {from} et attends la fin du décompte.|{from}から発進して離陸を待とう。|เริ่มปล่อยยานจาก {from} แล้วรอจนยานขึ้น
fly|Monte avec Espace. Dirige avec WASD, pivote avec Q/E et ralentis avec Ctrl. Rejoins l’espace.|スペース長押しで上昇しよう。WASDで操縦、Q/Eで回転、Ctrlで減速。宇宙を目指そう。|กด Space ค้างเพื่อขึ้นสู่อวกาศ ใช้ WASD บังคับ Q/E หมุน และ Ctrl ลดความเร็ว|Maintiens la poussée pour monter. Pilote avec les manches et ralentis avec le frein.|推進を長押しして宇宙へ。スティックで操縦し、減速ボタンで速度を落とそう。|กดเร่งค้างเพื่อขึ้นสู่อวกาศ ใช้จอยบังคับแล้วแตะลดความเร็วเพื่อเบรก
atlas|Ouvre la carte de l’univers dans l’espace.|宇宙に出たら宇宙マップを開こう。|เปิดแผนที่จักรวาลเมื่อถึงอวกาศ
search|Tape {to} dans la barre de recherche.|検索欄に「{to}」と入力しよう。|พิมพ์ {to} ในช่องค้นหา
select|Choisis {to} dans les résultats.|検索結果から{to}を選ぼう。|เลือก {to} จากผลการค้นหา
target|Définis {to} comme cible pour afficher le repère de vol.|{to}を目標に設定して飛行マーカーを表示しよう。|ตั้ง {to} เป็นเป้าหมายเพื่อแสดงเครื่องหมายนำทาง
warp|Le boost accélère brièvement. Choisis le saut vers {to} pour parcourir une longue distance.|ブーストは一時的な加速。遠くの{to}へはワープを選ぼう。|บูสต์เร่งยานช่วงสั้น ๆ เลือกวาร์ปเพื่อเดินทางไกลไป {to}
confirm|Vérifie la destination et le prix, puis confirme le saut.|行き先と料金を確認してワープを確定しよう。|ตรวจสอบปลายทางและราคาแล้วยืนยันวาร์ป
arrive|Saut vers {to} en cours. Attends l’arrivée.|{to}にワープ中。到着まで待とう。|กำลังวาร์ปไป {to} รอจนถึงปลายทาง
enter|Vise le repère et avance jusqu’à l’entrée sur {to}.|目印に向けて推進し、{to}に進入しよう。|หันไปทางจุดหมายแล้วเร่งจนเข้าเขต {to}
descend|Oriente le nez vers le bas et descends sous 800 m.|機首を下げ、高度800 m未満まで降りよう。|หันหัวยานลงแล้วลดระดับต่ำกว่า 800 ม.
land|Ralentis au-dessus d’une zone dégagée. Choisis Atterrir et attends le contact au sol.|開けた場所で減速し、着陸を選んで接地を待とう。|ลดความเร็วเหนือที่โล่ง เลือกลงจอดแล้วรอจนยานแตะพื้น
lunar|Vends les minerais lunaires sur Terre pour terminer.|地球で月の鉱石を売って訓練を終えよう。|ขายแร่จากดวงจันทร์ที่ Earth Trade เพื่อจบการฝึก
claim|Récupérer la récompense|報酬を受け取る|รับรางวัล
clear|Éloigne-toi de l’astre pour pouvoir sauter.|ワープできる距離まで天体から離れよう。|ถอยห่างจากดาวเพื่อวาร์ป
call|Appelle l’ascenseur à cet étage puis entre.|この階にエレベーターを呼んで乗ろう。|เรียกลิฟต์มาชั้นนี้แล้วเดินเข้าไป
dismiss|Ferme cette fenêtre pour continuer.|この画面を閉じて進もう。|ปิดหน้าต่างนี้เพื่อไปต่อ
sync|Enregistrement en cours. Reconnecte-toi si nécessaire.|保存中。接続が切れたら再接続しよう。|กำลังบันทึก หากขาดการเชื่อมต่อให้เชื่อมต่อใหม่`.split('\n').map(row=>{const [key,...v]=row.split('|');return [key,v]}))
const headings={
 en:['First Flight','Congratulations!',"You've successfully completed the tutorial.","Here's your reward!",'Reconnect and retry.'],
 my:['သင်ခန်းစာ','ဂုဏ်ယူပါတယ်။','သင်ခန်းစာကို အောင်မြင်စွာ ပြီးဆုံးပါပြီ။','ဒါက သင့်ဆုပါ။','ပြန်ချိတ်ပြီး ထပ်နှိပ်ပါ။'],
 fr:['PREMIER VOL','Félicitations !','Tu as terminé le tutoriel.','Voici ta récompense !','Reconnecte-toi et réessaie.'],
 ja:['初飛行','おめでとう！','チュートリアルをクリアしたよ。','報酬を受け取ろう！','再接続してもう一度試してね。'],
 th:['เที่ยวบินแรก','ยินดีด้วย!','คุณผ่านการฝึกแล้ว','นี่คือรางวัลของคุณ!','เชื่อมต่อใหม่แล้วลองอีกครั้ง']
}
const lang=value=>value===true?'my':Object.hasOwn(headings,value)?value:'en'
export const messages=value=>headings[lang(value)]
export function instruction(i,language,mobile,key=route[i]){
 const code=lang(language),out=i<46
 const idx=['fr','ja','th'].indexOf(code)
 const row=idx<0?words[key]:other[key],j=idx<0?Number(code==='my'):idx
 return (mobile&&row[j+(idx<0?2:3)]||row[j]).replace('{from}',out?'Earth':'Moon').replace('{to}',out?'Moon':'Earth')
}
export const reward={fp:500,rc:50}
export const css=`
#firstFlight,:is(#firstFlightDone,#firstFlightSkip){font:clamp(14px,1.9vw,18px)/1.45 'Fredoka One','Myanmar Text',sans-serif;color:white;letter-spacing:normal;text-transform:none;text-align:center}
#firstFlight{position:fixed;inset:0;width:100%;height:100%;padding:0;border:0;background:transparent;margin:0;overflow:hidden;pointer-events:none;z-index:2147483646}
#firstFlight *{pointer-events:none;box-sizing:border-box}
#firstFlight[hidden],#firstFlight [hidden]{display:none!important}
/* Same shell, rocket texture, heading and action tokens as the lobby and achievements. */
#firstFlight aside,body :is(#firstFlightDone,#firstFlightSkip){
 box-sizing:border-box;isolation:isolate;background:#000c14f5;border:2px solid #00aaff;
 border-radius:12px;box-shadow:0 0 44px #00aaff38;color:white;padding:0;
 text-shadow:none;font:16px/1.4 'Fredoka One','Myanmar Text',sans-serif;
}
#firstFlight aside{position:absolute;left:50%;transform:translateX(-50%);width:min(408px,79vw);overflow:hidden}
#firstFlight aside::before,:is(#firstFlightDone,#firstFlightSkip)::before{
 content:'';position:absolute;inset:0;pointer-events:none;z-index:-1;
 background:url('./textures/multiplayer-rocket-bg.webp') center top/100% auto repeat-y;opacity:.18
}
#firstFlight aside>b,body :is(#firstFlightDone,#firstFlightSkip) h2{
 display:flex;align-items:center;gap:7px;background:#086994;color:#fff;margin:0;padding:5px 7px;
 box-shadow:inset 0 -1px #00aaff;min-height:42px;letter-spacing:normal;text-shadow:none;
 font:18px/1.1 'Fredoka One','Myanmar Text',sans-serif;text-align:left;
}
#firstFlight aside>b::before,:is(#firstFlightDone,#firstFlightSkip) h2::before{
 content:'';flex:none;width:21px;height:21px;background:#ffda51;
 mask:url('./icons/achievement.svg') center/contain no-repeat
}
#firstFlight aside>b::after{content:attr(data-count);margin-left:auto;white-space:nowrap;font-size:15px}
#firstFlight aside>b::after{order:1}
#firstFlight button.flightSkip{order:2;pointer-events:auto;touch-action:manipulation;cursor:pointer;min-width:50px;min-height:30px;padding:3px 9px;font:inherit;font-size:14px;line-height:1.4;color:white;background:#8f3346;border:1px solid #ff93a1;border-radius:7px}
#firstFlight button.flightSkip:hover{background:#ae3749}
#firstFlight button.flightSkip:disabled{opacity:.65}
#firstFlight aside>div{padding:10px 13px;overflow-wrap:anywhere}
body :is(#firstFlightDone,#firstFlightSkip){position:fixed;inset:0;margin:auto;width:min(410px,88vw);height:fit-content;max-height:90dvh;overflow:auto;text-align:center}
body :is(#firstFlightDone,#firstFlightSkip) p{font:inherit;line-height:1.6;margin:15px 12px 12px;color:white}
body #firstFlightDone div{display:flex;justify-content:center;align-items:center;gap:9px;font-size:21px;margin:0 12px 13px;padding:10px;border:1px solid #fff;border-radius:6px;background:#001a2ca6}
body :is(#firstFlightDone,#firstFlightSkip) img{width:32px;height:32px;object-fit:contain}
body :is(#firstFlightDone,#firstFlightSkip) button{font:inherit;background:linear-gradient(#086e9e,#005583);padding:9px 20px;border-radius:7px;border:1px solid #00aaff;color:white;box-shadow:inset 0 2px #ffffff24;margin:0 0 14px;cursor:pointer}
body :is(#firstFlightDone,#firstFlightSkip) button:enabled:hover{filter:brightness(1.15)}
body :is(#firstFlightDone,#firstFlightSkip) small:not(:empty){display:block;padding:0 10px 12px}
@media(max-height:480px),(max-width:700px){
 #firstFlight aside{font-size:13px;width:min(360px,86vw)}
 #firstFlight aside>b,body :is(#firstFlightDone,#firstFlightSkip) h2{min-height:32px;font-size:15px;padding:4px 7px}
 #firstFlight aside>b::before,:is(#firstFlightDone,#firstFlightSkip) h2::before{width:17px;height:17px}
 #firstFlight aside>b::after{font-size:12px}
 #firstFlight aside>div{padding:6px 10px}
 body :is(#firstFlightDone,#firstFlightSkip){font-size:14px}
}
@media(max-height:480px) and (orientation:landscape){#firstFlight aside{max-width:54vw}}
#firstFlight i,#firstFlight em,#firstFlight span{top:0;left:0;will-change:transform}
#firstFlight i{position:absolute;box-shadow:0 0 0 5px #ffdb5450,0 0 18px #ffca37;border-radius:14px;outline:3px solid #ffdf65;animation:ffPulse 1.45s infinite}
#firstFlight em{position:absolute;color:#ffdf65;font:inherit;font-size:1.6em;filter:drop-shadow(0 2px 2px #06102e);transform:translate(-50%,-50%) rotate(var(--turn,0deg))}
#firstFlight em:after{content:'▼';display:block;animation:ffBob .82s ease-in-out infinite alternate}
#firstFlight span{position:absolute;transform:translate(-50%,-50%);background:#081831ed;color:#fff;border:2px solid #ffe780;border-radius:18px;padding:2px 9px;font-size:.88em}
:is(#firstFlightDone,#firstFlightSkip)[open]{animation:ffWin .42s ease-out}
:is(#firstFlightDone,#firstFlightSkip)::backdrop{background:#020a20b8}
/* The global flight HUD positions footer absolutely. Keep these actions in normal flow. */
body.referenceHUD dialog#firstFlightSkip[open],body dialog#firstFlightSkip[open]{
 display:block;box-sizing:border-box;min-height:0;height:fit-content;max-height:calc(100dvh - 24px);overflow:auto;
}
body dialog#firstFlightSkip h2{box-sizing:border-box;min-height:42px;padding:5px 7px}
body dialog#firstFlightSkip h2 strong{min-width:0;overflow-wrap:anywhere;font-weight:400}
body dialog#firstFlightSkip button[data-dismiss]{
 box-sizing:border-box;flex:0 0 32px;margin:0 0 0 auto!important;min-width:32px!important;width:32px!important;height:32px!important;min-height:32px!important;
 padding:0!important;border-radius:6px;border:1px solid #ff9292;background:linear-gradient(#e5454d,#b31f30)!important;font-size:18px;line-height:1
}
body dialog#firstFlightSkip #flightSkipWarning{margin:16px 18px;line-height:1.5;overflow-wrap:anywhere}
body dialog#firstFlightSkip .flightSkipActions{
 position:static;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;
 margin:0;padding:0 16px 16px;box-sizing:border-box;
}
body dialog#firstFlightSkip .flightSkipActions button{
 position:static;box-sizing:border-box;width:100%!important;min-width:0!important;min-height:44px!important;height:auto!important;
 margin:0!important;padding:9px 6px!important;white-space:normal;overflow-wrap:anywhere;font:inherit;line-height:1.4;
}
body dialog#firstFlightSkip .flightSkipActions [data-keep]{background:linear-gradient(#1296ce,#005d95)!important}
body dialog#firstFlightSkip .flightSkipActions [data-confirm]{background:linear-gradient(#ce3e4b,#9d2339)!important;border-color:#ff939b!important}
@media(max-width:335px){body dialog#firstFlightSkip .flightSkipActions{grid-template-columns:1fr;gap:8px}}
@media(max-height:350px){body dialog#firstFlightSkip #flightSkipWarning{margin:10px 14px}body dialog#firstFlightSkip .flightSkipActions{padding-bottom:10px}}
body #firstFlightSkip button:disabled{opacity:.58;cursor:wait}
body #firstFlightSkip small{color:#ffd189}
@keyframes ffWin{from{opacity:0;transform:translateY(16px) scale(.92)}}
@keyframes ffPulse{50%{opacity:.48}}
@keyframes ffBob{to{transform:translateY(-6px)}}
@media(prefers-reduced-motion:reduce){#firstFlight *,:is(#firstFlightDone,#firstFlightSkip){animation:none!important}}
`
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const skipCopy={
 en:['Skip','Skip the entire tutorial? You won’t receive the completion reward.','Couldn’t save. Try again.'],
 my:['ကျော်ရန်','သင်ခန်းစာအားလုံးကို ကျော်မှာလား။ ပြီးဆုံးခြင်းဆု ရမှာမဟုတ်ပါဘူး။','သိမ်းမရပါ။ ပြန်ကြိုးစားပါ။'],
 fr:['Passer','Passer tout le tutoriel ? Tu ne recevras pas la récompense finale.','Échec de la sauvegarde. Réessaie.'],
 ja:['スキップ','チュートリアルをすべてスキップしますか？クリア報酬はもらえません。','保存できませんでした。もう一度お試しください。'],
 th:['ข้าม','ข้ามบทแนะนำทั้งหมดหรือไม่ คุณจะไม่ได้รับรางวัลเมื่อจบ','บันทึกไม่สำเร็จ โปรดลองอีกครั้ง']
}
const skipTitles={
 en:['Skip tutorial?','Keep playing'],my:['သင်ခန်းစာ ကျော်မလား။','ဆက်ကစားမယ်'],
 fr:['Passer le tutoriel ?','Continuer'],ja:['スキップしますか？','続ける'],th:['ข้ามบทแนะนำไหม','เล่นต่อ']
}
export class Instructor{
 constructor(skip){
  if(!document.getElementById('firstFlightStyle')){const style=document.createElement('style');style.id='firstFlightStyle';style.textContent=css;document.head.append(style)}
  const root=this.root=document.createElement('div');root.id='firstFlight';root.hidden=true
  root.setAttribute('translate','no')
  if(root.showPopover)root.popover='manual'
  root.innerHTML='<aside role="status"><b></b><div></div></aside><i hidden></i><em hidden></em><span hidden></span>'
  document.body.append(root)
  ;[this.note,this.ring,this.arrow,this.range]=root.children
  if(skip){
   const b=this.skipButton=document.createElement('button')
   b.type='button';b.className='flightSkip'
   b.onpointerdown=e=>e.stopPropagation()
   b.onclick=e=>{e.stopPropagation();this.askSkip(skip)}
  }
 }
 closeSkip(){
  const d=this.skipDialog
  this.skipDialog=null
  if(d?.open)d.close()
  d?.remove()
 }
 askSkip(skip){
  if(this.skipDialog||!this.canSkip||this.index>=63)return
  this.hide()
  const d=this.skipDialog=document.createElement('dialog')
  d.id='firstFlightSkip';d.translate=false
  d.setAttribute('aria-labelledby','flightSkipTitle');d.setAttribute('aria-describedby','flightSkipWarning')
  d.innerHTML='<h2><strong id="flightSkipTitle"></strong><button type="button" data-dismiss>✕</button></h2><p id="flightSkipWarning"></p><div class="flightSkipActions"><button type="button" autofocus data-keep></button><button type="button" data-confirm></button></div><small role="alert"></small>'
  const [title,keep]=skipTitles[this.skipLang]
  const [close,cancel,confirm]=d.querySelectorAll('button')
  d.querySelector('strong').textContent=title
  d.querySelector('p').textContent=this.skipText[1]
  close.setAttribute('aria-label',keep);cancel.textContent=keep;confirm.textContent=this.skipText[0]
  const dismiss=()=>{if(!confirm.disabled)this.closeSkip()}
  close.onclick=cancel.onclick=dismiss
  d.oncancel=e=>{e.preventDefault();dismiss()}
  for(const type of ['keydown','keyup','pointerdown','click'])d.addEventListener(type,e=>e.stopPropagation())
  confirm.onclick=async()=>{
   if(confirm.disabled||this.skipDialog!==d)return
   confirm.disabled=cancel.disabled=close.disabled=true
   try{await skip()}catch{
    d.querySelector('small').textContent=this.skipText[2]
    confirm.disabled=cancel.disabled=close.disabled=false
   }
  }
  document.body.append(d);d.showModal()
 }
 hide(){if(this.root.hidePopover&&this.root.matches(':popover-open'))this.root.hidePopover();this.root.hidden=true;if(this.dialog){this.dialog.remove();this.dialog=null}}
 destroy(){this.closeSkip();this.hide();this.dialog?.remove();this.root.remove()}
 show(i,key,language,mobile,button,canSkip=false){
  const {root,note,ring,arrow,range}=this
  if(root.hidden)root.hidden=false
  const modal=document.querySelector('dialog:modal')
  if(this.skipButton&&root.parentNode!==(modal||document.body)){
   ;(modal||document.body).append(root)
  }
  if(root.showPopover&&(!root.matches(':popover-open')||modal!==this.modal)){
   this.modal=modal
   if(root.matches(':popover-open'))root.hidePopover()
   root.showPopover()
  }
  const msg=instruction(i,language,mobile,key)
  if(this.msg!==msg||this.index!==i||this.canSkip!==canSkip){
   this.canSkip=canSkip
   this.msg=msg;this.index=i
   note.firstChild.textContent=messages(language)[0];note.firstChild.dataset.count=(rank(i)+1)+' / '+route.length
   if(this.skipButton&&canSkip&&i<63){
    this.skipLang=lang(language)
    this.skipText=skipCopy[this.skipLang]
    this.skipButton.textContent=this.skipText[0]
    note.firstChild.append(this.skipButton)
   }
   note.lastChild.textContent=msg
   note.animate?.([{opacity:.3},{opacity:1}],{duration:220})
  }
  if(button!==this.button){this.button=button;button?.scrollIntoView?.({block:'nearest',inline:'nearest'})}
  this.height=note.offsetHeight
 }
 place(button,point,camera,distance){
  const {ring,arrow,range,note,index:i}=this
  const w=innerWidth,h=innerHeight
  const r=button?.getBoundingClientRect()
  let x,y,turn=0
  const noRing=!(r?.width&&r.height)
  if(ring.hidden!==noRing)ring.hidden=noRing
  if(range.hidden===!!point)range.hidden=!point
  if(!ring.hidden){
   if(this.rx!==r.left||this.ry!==r.top){
    this.rx=r.left;this.ry=r.top;ring.style.transform='translate3d('+(r.left-4)+'px,'+(r.top-4)+'px,0)'
   }
   if(this.rw!==r.width){this.rw=r.width;ring.style.width=r.width+8+'px'}
   if(this.rh!==r.height){this.rh=r.height;ring.style.height=r.height+8+'px'}
   x=r.left+r.width/2;y=r.top-26
   if(y<25){turn=180;y=r.bottom+26}
   if(r.left>w*.84&&r.top>h*.65){turn=-90;x=r.left-26;y=r.top+r.height/2}
  }else if(point){
   const p=(this.projected??=point.clone()).copy(point).project(camera),behind=p.z>1
   const dx=p.x*(behind?-1:1),dy=-p.y*(behind?-1:1)
   x=w*(1+dx)/2;y=h*(1+dy)/2-22
   if(behind||x<30||x>w-30||y<40||y>h-30){
    turn=Math.atan2(-dx*w,dy*h)*180/Math.PI
    const scale=Math.max(Math.abs(dx),Math.abs(dy),.001)
    x=w*(.5+dx/scale*.43);y=h*(.5+dy/scale*.38)
    if(behind&&Math.abs(dx)+Math.abs(dy)<.001){x=w-42;turn=-90}
   }
   if(this.label!==distance){this.label=distance;range.textContent=distance}
   const dxLabel=Math.round(clamp(x,55,w-55)),dyLabel=Math.round(clamp(y-33,20,h-20))
   if(dxLabel!==this.lx||dyLabel!==this.ly){
    this.lx=dxLabel;this.ly=dyLabel
    range.style.transform='translate3d('+dxLabel+'px,'+dyLabel+'px,0) translate(-50%,-50%)'
   }
  }
  if(arrow.hidden===Number.isFinite(x+y))arrow.hidden=!Number.isFinite(x+y)
  if(!arrow.hidden){
   const ax=Math.round(clamp(x,18,w-18)),ay=Math.round(clamp(y,22,h-22)),a=Math.round(turn)
   if(this.ax!==ax||this.ay!==ay||this.angle!==a){
    this.ax=ax;this.ay=ay;this.angle=a
    arrow.style.transform='translate3d('+ax+'px,'+ay+'px,0) translate(-50%,-50%) rotate('+a+'deg)'
   }
  }
  const height=this.height,top=[6,11,14,17,22,33,40,45,55,62].includes(i)?8:Math.min(h*.16,98)
  let pos=top
  if((r&&r.top<top+height+50&&r.bottom>top-50)||Math.abs(y-top-height/2)<height/2+60)pos=h-height-Math.min(102,h*.2)
  if(this.noteTop!==pos){this.noteTop=pos;note.style.top=Math.max(5,pos)+'px'}
 }
 complete(language,amount,claim){
  if(this.dialog?.open&&this.locale===language)return;this.locale=language
  this.hide()
  const d=this.dialog=document.createElement('dialog');d.id='firstFlightDone'
  d.translate=false;d.innerHTML='<h2>'+messages(language)[1]+'</h2><p>'+messages(language)[2]+'<br>'+messages(language)[3]+'</p><div><img alt="FP" src="icons/currency/fp.png?v=96">'+Number(amount.fp)+' &nbsp; <img alt="RC" src="icons/currency/rc.png?v=96">'+Number(amount.rc)+'</div><button>'+instruction(63,language,false)+'</button><small></small>'
  d.oncancel=e=>e.preventDefault()
  d.querySelector('button').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await claim()}catch{b.disabled=false;d.querySelector('small').textContent=messages(language)[4]}}
  document.body.append(d);d.showModal()
 }
}
