import {openChoiceMenu,installSelectionMenus} from './selection-menu.js?v=187';
import {LANGUAGE_CODES,MYANMAR_UI} from './ui-languages.js?v=91';
import {OFFLINE_UI} from './ui-offline-translations.js?v=91';
import {UI_STRINGS} from './ui-strings.js?v=91';
import {extendUITranslations,extendHelpTranslations,extendExtraTranslations} from './ui-v85-translations.js?v=91';
extendUITranslations(MYANMAR_UI,OFFLINE_UI);extendHelpTranslations(MYANMAR_UI,OFFLINE_UI);extendExtraTranslations(MYANMAR_UI,OFFLINE_UI);
import {extendCompactTranslations} from './ui-v86-translations.js?v=91';
extendCompactTranslations(MYANMAR_UI,OFFLINE_UI);
import {extendPreviewTranslations} from './ui-v87-translations.js?v=91';
extendPreviewTranslations(MYANMAR_UI,OFFLINE_UI);
Object.assign(MYANMAR_UI,{
 "Event Broadcast": "ဖြစ်ရပ် ကြေညာချက်",
 "Download Instantly": "တိုက်ရိုက် ဒေါင်းလုဒ်လုပ်ရန်",
 "Download from Website": "ဝက်ဘ်ဆိုက်မှ ဒေါင်းလုဒ်လုပ်ရန်",
 "The Zero Gravity Mobile Edition development build is now available for Android!": "The Zero Gravity Mobile Edition စမ်းသပ်ဗားရှင်းကို Android အတွက် ယခု ရယူနိုင်ပါပြီ!",
 "Download the app and experience The Zero Gravity on mobile. Please note that the game is still in early development, and some features may be incomplete or contain bugs.": "အက်ပ်ကို ဒေါင်းလုဒ်လုပ်ပြီး The Zero Gravity ကို မိုဘိုင်းဖုန်းပေါ်တွင် ကစားကြည့်ပါ။ ဂိမ်းသည် ဖွံ့ဖြိုးတိုးတက်ရေး အစပိုင်းတွင်သာ ရှိသေးသောကြောင့် အချို့လုပ်ဆောင်ချက်များ မပြည့်စုံသေးခြင်း သို့မဟုတ် ချို့ယွင်းချက်များ ရှိနိုင်ပါသည်။",
 "Checking the latest Android build…": "နောက်ဆုံးထွက် Android ဗားရှင်းကို စစ်ဆေးနေသည်…",
 "The Android download is currently unavailable. Please try again or visit the official website.": "Android အက်ပ်ကို လက်ရှိ ဒေါင်းလုဒ်လုပ်၍ မရသေးပါ။ ထပ်စမ်းကြည့်ပါ သို့မဟုတ် တရားဝင် ဝက်ဘ်ဆိုက်သို့ သွားပါ။"
});
// Source phrases stay in English. Only rendered labels use the selected locale.
for (const row of `
Close connection warning|ချိတ်ဆက်မှု သတိပေးချက်ကို ပိတ်ရန်|Fermer l’alerte de connexion|接続の警告を閉じる|ปิดคำเตือนการเชื่อมต่อ
Unable to connect to server|ဆာဗာသို့ ချိတ်ဆက်၍ မရပါ|Connexion au serveur impossible|サーバーに接続できません|ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้
We couldn't reach the flight server. Check your internet connection.|ပျံသန်းမှုဆာဗာကို ချိတ်ဆက်လို့ မရပါ။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပါ။|Le serveur de vol est inaccessible. Vérifiez votre connexion Internet.|フライトサーバーに接続できません。インターネット接続を確認してください。|เชื่อมต่อกับเซิร์ฟเวอร์การบินไม่ได้ โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ต
If your internet provider blocks access to the server, try using a VPN.|အင်တာနက်ဝန်ဆောင်မှုပေးသူက ဆာဗာကို ပိတ်ထားပါက VPN ဖြင့် ချိတ်ဆက်ကြည့်ပါ။|Si votre fournisseur d’accès bloque le serveur, essayez un VPN.|プロバイダーがサーバーへの接続を制限している場合は、VPN をお試しください。|หากผู้ให้บริการอินเทอร์เน็ตปิดกั้นการเข้าถึงเซิร์ฟเวอร์ ให้ลองใช้ VPN
Close this message to retry up to three times. Once your connection is back, refresh the page.|ဒီစာကို ပိတ်လိုက်ရင် သုံးကြိမ်အထိ ပြန်ချိတ်ပါမယ်။ လိုင်းပြန်ရတဲ့အခါ စာမျက်နှာကို ပြန်ဖွင့်ပါ။|Fermez ce message pour relancer la connexion jusqu’à trois fois. Une fois la connexion rétablie, actualisez la page.|このメッセージを閉じると、最大3回再接続します。接続が復旧したらページを再読み込みしてください。|ปิดข้อความนี้เพื่อลองเชื่อมต่ออีกไม่เกิน 3 ครั้ง เมื่อเชื่อมต่อได้แล้ว ให้รีเฟรชหน้าเว็บ
Refresh Page|စာမျက်နှာ ပြန်ဖွင့်ရန်|Actualiser la page|ページを再読み込み|รีเฟรชหน้าเว็บ
Connecting to flight server…|ပျံသန်းမှုဆာဗာကို ချိတ်ဆက်နေသည်…|Connexion au serveur de vol…|フライトサーバーに接続中…|กำลังเชื่อมต่อกับเซิร์ฟเวอร์การบิน…
Close Inventory|ပစ္စည်းအိတ် ပိတ်ရန်|Fermer l’inventaire|持ち物を閉じる|ปิดคลัง
PREPARING FOR LAUNCH|ပျံတက်ရန် ပြင်ဆင်နေသည်|PRÉPARATION DU DÉCOLLAGE|打ち上げ準備中|กำลังเตรียมขึ้นบิน
FREE FLIGHT|လွတ်လပ်စွာ ပျံသန်းမှု|VOL LIBRE|自由飛行|บินอิสระ
DESCENDING|ဆင်းသက်နေသည်|DESCENTE|降下中|กำลังลงจอด
COUNTDOWN|အချိန်ရေတွက်နေသည်|COMPTE À REBOURS|カウントダウン|นับถอยหลัง
LOCAL SURFACE|လက်ရှိမျက်နှာပြင်|SURFACE LOCALE|現在の地表|พื้นผิวบริเวณนี้
INERTIAL FLIGHT|အရှိန်ဖြင့် ဆက်ပျံနေသည်|VOL INERTIEL|慣性飛行|บินด้วยแรงเฉื่อย
PAUSED|ခေတ္တရပ်ထားသည်|EN PAUSE|一時停止|หยุดชั่วคราว
MOVE HUD|မျက်နှာပြင်ခလုတ်များ ရွှေ့ရန်|DÉPLACER L’INTERFACE|表示位置を変更|ย้ายส่วนแสดงผล
WARP ACTIVE|အမြန်ခရီးသွားနေသည်|DISTORSION ACTIVE|ワープ中|กำลังวาร์ป
AUTOPILOT|အလိုအလျောက်မောင်းစနစ်|PILOTAGE AUTOMATIQUE|自動操縦|ระบบบินอัตโนมัติ
SURFACE|မျက်နှာပြင်|AU SOL|地表|พื้นผิว
TOUCHDOWN|ဆင်းသက်ပြီးပါပြီ|ATTERRISSAGE RÉUSSI|着陸完了|ลงจอดแล้ว
WARP DRIVE|အမြန်ခရီးသွားစနစ်|MOTEUR DE DISTORSION|ワープ航法|ระบบวาร์ป
Boost|အရှိန်မြှင့်ရန်|Accélération|ブースト|บูสต์
Snow|နှင်းကျ|Neige|雪|หิมะ
Snowstorm|နှင်းမုန်တိုင်း|Tempête de neige|吹雪|พายุหิมะ
Rain / Snow|မိုးနှင့်နှင်း|Pluie et neige|みぞれ|ฝนและหิมะ
Surface|မျက်နှာပြင်|Au sol|地表|พื้นผิว
Loading...|ဖွင့်နေသည်…|Chargement…|読み込み中…|กำลังโหลด…
All systems|ကြယ်စနစ်အားလုံး|Tous les systèmes|すべての星系|ระบบทั้งหมด
Loading Resources...|ဂိမ်းဖိုင်များ ဖွင့်နေသည်…|Chargement des ressources…|リソースを読み込み中…|กำลังโหลดทรัพยากร…
Download Resources|ဂိမ်းဖိုင်များ ဒေါင်းလုဒ်လုပ်ရန်|Télécharger les ressources|リソースをダウンロード|ดาวน์โหลดทรัพยากร
Translate game UI|ဂိမ်းစာသားများ ဘာသာပြန်ရန်|Traduire l’interface|ゲーム画面を翻訳|แปลส่วนติดต่อเกม
Got it|သိပါပြီ|Compris|わかった|เข้าใจแล้ว
Explore new bases, islands and caves in every mode. Swim on Earth or dive into Titan’s golden methane lakes.|မုဒ်အားလုံးမှာ စခန်းသစ်တွေ၊ ကျွန်းတွေနဲ့ ဂူတွေကို စူးစမ်းပါ။ ကမ္ဘာမှာ ရေကူးပါ၊ ဒါမှမဟုတ် Titan ရဲ့ ရွှေဝါရောင် မီသိန်းအိုင်တွေထဲ ရေငုပ်ကြည့်ပါ။|Explorez les nouvelles bases, îles et grottes dans tous les modes. Nagez sur Terre ou plongez dans les lacs de méthane dorés de Titan.|全モードで新しい基地や島、洞窟を探検しよう。地球で泳いだり、タイタンの黄金色のメタン湖に潜ったりできます。|สำรวจฐานใหม่ เกาะ และถ้ำได้ทุกโหมด ว่ายน้ำบนโลกหรือดำน้ำในทะเลสาบมีเทนสีทองของไททัน
New Terrains|မြေပြင်ပုံစံသစ်|Nouveaux terrains|新しい地形|ภูมิประเทศใหม่
Terrain Loading Animation|မြေပြင်ပေါ်လာပုံ လှုပ်ရှားမှု|Animation de chargement du terrain|地形の読み込みアニメーション|ภาพเคลื่อนไหวขณะโหลดภูมิประเทศ
Terrain Fade Effect|မြေပြင် တဖြည်းဖြည်းပေါ်လာခြင်း|Fondu du terrain|地形のフェード|การค่อย ๆ แสดงภูมิประเทศ
Terrain Unloading Animation|မြေပြင်ပျောက်သွားပုံ လှုပ်ရှားမှု|Animation de retrait du terrain|地形の非表示アニメーション|ภาพเคลื่อนไหวเมื่อซ่อนภูมิประเทศ
Tree LOD Transition Animation|သစ်ပင်အသေးစိတ် ပြောင်းလဲပုံ|Transition du niveau de détail des arbres|木の詳細度の切り替え|การเปลี่ยนระดับรายละเอียดต้นไม้
Unable to Join Multiplayer|အများနှင့်ကစားရန် ဝင်မရပါ|Impossible de rejoindre le mode multijoueur|マルチプレイに参加できません|ไม่สามารถเข้าร่วมโหมดผู้เล่นหลายคน
Board ship · F|ယာဉ်ပေါ်တက်ရန် · F|Monter à bord · F|搭乗する · F|ขึ้นยาน · F
walk back to board|ယာဉ်ဆီ ပြန်လျှောက်ပါ|Revenez au vaisseau|宇宙船に戻る|เดินกลับไปขึ้นยาน
m across|မီတာ အကျယ်|m de large|m 幅|ม. กว้าง
🌍 Current Celestial Body 🌍|🌍 လက်ရှိရောက်ရှိနေသော ကောင်းကင်ကိုယ်ထည် 🌍|🌍 Astre actuel 🌍|🌍 現在の天体 🌍|🌍 เทห์ฟากฟ้าปัจจุบัน 🌍
Deep Space|အာကာသအဝေးပိုင်း|Espace lointain|深宇宙|ห้วงอวกาศลึก
Flight|ပျံသန်းမှု|Vol|飛行|การบิน
FLIGHT DECK|ယာဉ်မောင်းခန်း|POSTE DE PILOTAGE|操縦席|ห้องนักบิน
Travel tools|ခရီးသွားကိရိယာများ|Outils de voyage|移動ツール|เครื่องมือเดินทาง
Solar System|နေအဖွဲ့အစည်း|Système solaire|太陽系|ระบบสุริยะ
All objects|အရာဝတ္ထုအားလုံး|Tous les objets|すべての天体|วัตถุทั้งหมด
Nearest first|အနီးဆုံးမှစ၍|Les plus proches d’abord|近い順|ใกล้ที่สุดก่อน
Terrestrial Planet|ကျောက်သားဂြိုဟ်|Planète tellurique|地球型惑星|ดาวเคราะห์หิน
Select a world to inspect and lock a destination.|ကြည့်ရှုပြီး ခရီးဆုံးသတ်မှတ်ရန် ကမ္ဘာတစ်ခု ရွေးပါ။|Sélectionnez un monde à examiner et définissez votre destination.|天体を選んで詳細を確認し、目的地を設定してください。|เลือกดาวเพื่อดูข้อมูลและกำหนดจุดหมาย
Avg. Temp.|ပျမ်းမျှအပူချိန်|Temp. moyenne|平均気温|อุณหภูมิเฉลี่ย
Distance|အကွာအဝေး|Éloignement|距離|ระยะทาง
Radius|အချင်းဝက်|Rayon|半径|รัศมี
Birthday (private)|မွေးနေ့ (သီးသန့်)|Anniversaire (privé)|誕生日（非公開）|วันเกิด (ส่วนตัว)
Privacy|ကိုယ်ရေးလုံခြုံမှု|Confidentialité|プライバシー|ความเป็นส่วนตัว
Privacy Policy ↗|ကိုယ်ရေးအချက်အလက် မူဝါဒ ↗|Politique de confidentialité ↗|プライバシーポリシー ↗|นโยบายความเป็นส่วนตัว ↗
Terms of Service ↗|ဝန်ဆောင်မှုစည်းမျဉ်းများ ↗|Conditions d’utilisation ↗|利用規約 ↗|ข้อกำหนดการใช้บริการ ↗
PLACES|နေရာများ|LIEUX|場所|สถานที่
Flight assist|ပျံသန်းမှုအကူ|Aide au pilotage|飛行支援|ระบบช่วยบิน
Trading Center|ကုန်သွယ်ရေးစခန်း|Centre de commerce|交易所|ศูนย์การค้า
Crafting Center|ပစ္စည်းဖန်တီးရေးစခန်း|Atelier|製作所|ศูนย์สร้างไอเทม
Ready|အသင့်ဖြစ်ပြီ|Prêt|準備完了|พร้อม
Claim|ရယူရန်|Récupérer|受け取る|รับ
Trade|ရောင်းဝယ်ရန်|Échanger|取引|ซื้อขาย
Craft|ဖန်တီးရန်|Fabriquer|製作|สร้าง
Night|ည|Nuit|夜|กลางคืน
Twilight|ဆည်းဆာ|Crépuscule|薄明|ช่วงโพล้เพล้
Plains|လွင်ပြင်|Plaines|平原|ที่ราบ
Birch Forest|ဘတ်ချ်သစ်တော|Boulaie|シラカバの森|ป่าเบิร์ช
Desert|သဲကန္တာရ|Désert|砂漠|ทะเลทราย
Snowy Tundra|နှင်းဖုံးမြေပြန့်|Toundra enneigée|雪のツンドラ|ทุนดราหิมะ
Alpine Forest|တောင်ပေါ်သစ်တော|Forêt alpine|高山林|ป่าภูเขาสูง
ON FOOT|လမ်းလျှောက်နေသည်|À PIED|徒歩|เดินเท้า
FIRST PERSON|ကိုယ်တိုင်မြင်ကွင်း|VUE SUBJECTIVE|一人称視点|มุมมองบุคคลที่หนึ่ง
THIRD PERSON|အပြင်ဘက်မြင်ကွင်း|VUE EXTÉRIEURE|三人称視点|มุมมองบุคคลที่สาม
GROUND CONTACT|မြေပြင်နှင့် ထိနေသည်|AU SOL|接地|สัมผัสพื้น
SURFACE FLIGHT|မြေပြင်အနီး ပျံသန်းနေသည်|VOL DE SURFACE|地表飛行|บินเหนือพื้นผิว
PARKED|ရပ်ထားသည်|À L’ARRÊT|駐機中|จอดอยู่
FLYING|ပျံသန်းနေသည်|EN VOL|飛行中|กำลังบิน
LANDING GEAR DEPLOYED|ဆင်းသက်ရန် ဘီးချထားသည်|TRAIN SORTI|着陸脚展開|กางขาลงจอดแล้ว
LANDING GEAR RETRACTED|ဆင်းသက်ဘီး သိမ်းထားသည်|TRAIN RENTRÉ|着陸脚格納|เก็บขาลงจอดแล้ว
Active Servers|ဖွင့်ထားသော ဆာဗာများ|Serveurs actifs|稼働中のサーバー|เซิร์ฟเวอร์ที่เปิดอยู่
players online|ဦး အွန်လိုင်းရှိသည်|joueurs en ligne|人がオンライン|ผู้เล่นออนไลน์
player online|ဦး အွန်လိုင်းရှိသည်|joueur en ligne|人がオンライン|ผู้เล่นออนไลน์
Time Left|ကျန်ချိန်|Temps restant|残り時間|เวลาที่เหลือ
Pings|တုံ့ပြန်ချိန်|Latence|応答時間|ค่าปิง
Boost cooldown|အရှိန်မြှင့်ရန် စောင့်ချိန်|Recharge du boost|ブーストの回復|เวลารอบูสต์
Boost ready|အရှိန်မြှင့်နိုင်ပြီ|Boost prêt|ブースト準備完了|บูสต์พร้อม
Boost armed|အရှိန်မြှင့်ရန် အသင့်|Boost activé|ブースト待機中|เตรียมบูสต์แล้ว
hold Thrust|တွန်းအားခလုတ်ကို ဖိထားပါ|Maintenez la poussée|推進を長押し|กดแรงขับค้างไว้
Boost unavailable inside bodies|ဂြိုဟ်ပေါ်တွင် အရှိန်မြှင့်၍ မရပါ|Boost indisponible sur les astres|天体内ではブーストを使用できません|ใช้บูสต์บนดาวไม่ได้
Swim up|ရေပေါ်တက်ရန်|Remonter|浮上|ว่ายขึ้น
Dive|ရေငုပ်ရန်|Plonger|潜る|ดำน้ำ
Retry translation|ထပ်မံဘာသာပြန်ရန်|Réessayer la traduction|再翻訳|แปลอีกครั้ง
Apply language|ဘာသာစကား သတ်မှတ်ရန်|Appliquer la langue|言語を適用|ใช้ภาษา
`.trim().split('\n')) {
 const [en,my,fr,ja,th]=row.split('|')
 UI_STRINGS.add(en)
 Object.assign(MYANMAR_UI,{[en]:my})
 for(const [code,value] of Object.entries({fr,ja,th})) OFFLINE_UI[code][en]=value
}
const ROOTS='#flightConnectionWarning,#flightNotice,#cockpitFrame,#targetDock,#statsDock,#cameraDock,#moreDock,#railBookmarks,#exitShipBtn,#inventoryBtn,#surfacePhase,#modeText,#gearStatus,#shipStatus,#boostTimerText,#accountPage-account,#accountPage-security,#planetMapMenu,#resourceDownload,#homeExperiment,#homeExperimentFade,.homePlayTransition,#travelScreen,#startupIntro,#multiplayerLobby,.awardHud,.achievementToast,.imageViewer,.desktopHelp,#debugWindow,#boot,#rotatePrompt,#fatal,#missionPanel,#beginnerTutorial,#navInfo,#toast,#jumpStatus,#warpOverlay,#shipPanel,#shipStatusPanel,#exploreStatus,#exploreControls,#restoreInterface,#location,#launchCountdown,#walkHint,#walkHelp,#wallet,#miningHint,#vitals,#flightGauge,#flightPad,#flightRight,#freeCameraSpeed,#orbitZoom,#earthWeather,.gameSelectionDialog,.voicePlayer,dialog,#touchControls,#flightMode,#mapDialog,#routeDialog,#tourDialog,#placesDialog,#warpConfirmDialog,#targetPanel,#desktopControls,.emojiPicker,#settingsDialog,#helpDialog,#hudDialog,#utilityMenu,#accountGate,#accountDialog,#inventoryDialog,#craftingDialog,#tradeDialog,#friendsPanel,#globalChat,#chatPlayerProfile,#messageEditor,#photoLibrary,#chatPhotoLibrary,#friendsPhotoLibrary,#messagePhotoLibrary,#avatarCropPanel,.chatActionDialog,#gameTop,#walkTouch,#surfacePanel,#gearBar,#bodyReadout,.messageActionPopup';
const SKIP='script,style,canvas,svg,code,pre,#retiredControls,input,textarea,[translate=no],.noTranslate,#systemLanguageOpen,#chatLanguageOpen,#entryLanguageOpen,.languageChoiceOptions,.gameSelectTrigger,.homeName,.homeId,.homeBalance,.ServerNameText,.multiplayerRosterIdentity strong,.multiplayerServerDetails h3,.homeIdentity strong,#languageStatus,.chatMessage,.friendMessage,.conversationPreview,.conversationCard strong,.friendCard strong,.friendCard small,.friendCard p,.roomDetailsContent>h3,#chatProfileName,#chatProfileUsername,#chatProfileBio,#chatProfileJoined,#accountHeading,#accountUsernameText,#accountGreeting,#moderationReason,#moderationDate,#accountBalances,#accountUserEmail,#accountUserId,#accountInfoUsername,#accountJoinedDate,#accountInfoJoined,#accountProgressSummary,#accountCurrencySummary,#accountInventoryCount,#accountSessionCount,#accountBlockCount,#accountSecurityDetail .accountSessionRow,#accountDataDetail,#bodyName,#brand,#catalog b,#selection h2,#targetName,.bodyLabel,#targetTitle,#debugTelemetry,#debugLogs,#debugAccountsList,#debugAccountIdentity,#debugAccountHistory,#debugReportsList,#debugMessageLogsList,.friendRoomHead h3,.friendRoomHead p,.gifGrid,.voiceTranscript';
const TITLES=new Set(['The Zero Gravity','The Zero Gravity - Web','THE ZERO GRAVITY · WEB','WEB EDITION','The Zero Gravity – Web']);
export const LANGUAGE_NAMES={en:{en:'English',my:'Burmese',fr:'French',ja:'Japanese',th:'Thai'},my:{en:'အင်္ဂလိပ်',my:'မြန်မာ',fr:'ပြင်သစ်',ja:'ဂျပန်',th:'ထိုင်း'},fr:{en:'Anglais',my:'Birman',fr:'Français',ja:'Japonais',th:'Thaï'},ja:{en:'英語',my:'ビルマ語',fr:'フランス語',ja:'日本語',th:'タイ語'},th:{en:'อังกฤษ',my:'พม่า',fr:'ฝรั่งเศส',ja:'ญี่ปุ่น',th:'ไทย'}};
const UI_PREFIXES=['Friends ·','Joined:','Ready ·','Preparing ·','Entering','Leaving','Next reward:','Host ·','Server:'];
const TRAVEL=/^(Entering|Leaving) (.+?)(\.{3}|…)?$/;
const DAY=/^Day (\d+)( is ready now\.)?$/;
const CYCLE=/^(\d+)-Day Cycle$/;
const STEP=/^Getting started (\d+) \/ (\d+)$/;
const NUMBERED=/^(\d+\. )(.+)$/;
const dynamic=/^(?:Ship \d+ m · walk back to board|\d+ m across|(?:\d+|\d+\s*\/\s*\d+) (?:players? online|[Aa]ctive [Ss]ervers)|(?:👑 Host|Pings|Time Left|Players): .+|.+ · .+|(?:↓|◎) .+)$/
const knownUI=text=>dynamic.test(text)||UI_STRINGS.has(text)||UI_PREFIXES.some(prefix=>text.startsWith(prefix+' '))||DAY.test(text)||CYCLE.test(text)||STEP.test(text)||UI_STRINGS.has(text.match(NUMBERED)?.[2]);
export function systemText(text,language='en'){
 if(TITLES.has(text))return text;
 const dictionary=language==='my'?MYANMAR_UI:OFFLINE_UI[language];if(!dictionary)return text;
 // Phrase templates keep destinations, numerals, and punctuation in natural locale order.
 const travel=text.match(TRAVEL);
 if(travel){
  const [,action,body,punctuation='']=travel,leaving=action==='Leaving';
  const phrases={my:body+' '+(leaving?'မှထွက်ခွာနေသည်':'သို့ဝင်ရောက်နေသည်'),fr:leaving?(/^[aeiouyéèêàâîôûù]/i.test(body)?'Départ d’':'Départ de ')+body:'Arrivée sur '+body,ja:body+(leaving?'から離脱中':'に進入中'),th:(leaving?'กำลังออกจาก':'กำลังเข้าสู่')+body};
  return phrases[language]+punctuation;
 }
 const day=text.match(DAY);
 if(day){
  const [,n,ready]=day;
  const phrases={my:ready?n+' ရက်မြောက်ဆုကို ထုတ်ယူနိုင်ပါပြီ။':n+' ရက်',fr:ready?'La récompense du jour '+n+' est prête.':'Jour '+n,ja:ready?n+'日目の報酬を受け取れます。':n+'日目',th:ready?'รับรางวัลวันที่ '+n+' ได้แล้ว':'วันที่ '+n};
  return phrases[language];
 }
 const cycle=text.match(CYCLE);
 if(cycle){const n=cycle[1];return {my:n+' ရက် စက်ဝန်း',fr:'Cycle de '+n+' jours',ja:n+'日間サイクル',th:'รอบ '+n+' วัน'}[language]}
 const step=text.match(STEP);
 if(step){const count=step[1]+' / '+step[2];return {my:'စတင်လေ့လာခြင်း '+count,fr:'Premiers pas : '+count,ja:'はじめに '+count,th:'เริ่มต้นใช้งาน '+count}[language]}
 if(Object.hasOwn(dictionary,text))return dictionary[text];
 const across=text.match(/^(\d+) m across$/)
 if(across)return across[1]+' '+dictionary['m across']
 const walk=text.match(/^Ship (\d+) m · walk back to board$/)
 if(walk)return dictionary.Ship+' '+walk[1]+' m · '+dictionary['walk back to board']
 const online=text.match(/^(\d+(?:\s*\/\s*\d+)?) (players? online|[Aa]ctive [Ss]ervers)$/)
 if(online)return online[1]+' '+dictionary[online[2]==='active servers'?'Active Servers':online[2]]
 const server=text.match(/^(👑 )?(Host|Players|Pings|Time Left): (.+)$/)
 if(server)return (server[1]||'')+(dictionary[server[2]]||server[2])+': '+server[3]
 if(/^[↓◎] /.test(text))return text.slice(0,2)+systemText(text.slice(2),language)
 if(text.includes(' · ')&&!UI_PREFIXES.some(p=>text.startsWith(p+' ')))return text.split(' · ').map(part=>dictionary[part]??part).join(' · ')
 const numbered=text.match(NUMBERED);if(numbered&&Object.hasOwn(dictionary,numbered[2]))return numbered[1]+dictionary[numbered[2]];
 for(const prefix of UI_PREFIXES)if(text.startsWith(prefix+' ')&&dictionary[prefix])return dictionary[prefix]+text.slice(prefix.length);
 return text;
}
// Frequent HUD writes use the same source record as menu updates. Avoid
// writing English into the DOM and then replacing it with a translation.
export function writeUI(node,source){
 if(!node)return
 const controller=mountedLocales.get(node.ownerDocument)
 if(controller)controller.write(node,String(source))
 else if(node.textContent!==String(source))node.textContent=String(source)
}
const mountedLocales=new WeakMap(),LOGIN_ROOTS='#accountGate,#boot,#startupIntro,#rotatePrompt,#fatal,.loginLanguageChoice,.signupSelection';
export function installLoginLocalization(root){const controller=installLocalization(root.ownerDocument,{loginOnly:true});controller.bindLogin(root);return controller}
export function installLocalization(doc,{storage,observe=true,loginOnly=false}={}){
 const existing=mountedLocales.get(doc);if(existing){if(!loginOnly)existing.enterGame();return existing}
 if(!storage)try{storage=doc.defaultView?.localStorage||globalThis.localStorage}catch{}
 let loginScope=loginOnly,selections=null,loginObserver,loginPicker;
 const activeRoots=()=>loginScope?LOGIN_ROOTS:ROOTS;
 let language='en',chatLanguage='en',scheduled=false,disposed=false,observer;try{language=storage.getItem('tzg-language-v1')||'en';chatLanguage=storage.getItem('tzg-chat-language-v1')||'en'}catch{}if(!LANGUAGE_CODES.includes(language))language='en';if(!LANGUAGE_CODES.includes(chatLanguage))chatLanguage='en';
 const records=new WeakMap(),attributes=new WeakMap(),reverse=new Map(),dirty=new Set();for(const dictionary of [MYANMAR_UI,...Object.values(OFFLINE_UI)])for(const [source,value]of Object.entries(dictionary)){UI_STRINGS.add(source);reverse.set(value,source)}
 const field=doc.getElementById('gameLanguage'),chatField=doc.getElementById('chatTranslationLanguage'),status=doc.getElementById('languageStatus');
 const eligible=node=>node?.closest?.(activeRoots())&&(node.closest('[data-ui-text]')||!node.closest(SKIP));
 const sourceOf=text=>UI_STRINGS.has(text)?text:reverse.get(text)||text;
 const textNode=node=>{const parent=node.parentElement;if(!eligible(parent)&&!records.has(node))return;const current=node.nodeValue||'',trim=current.trim();let record=records.get(node);if(!record||record.last!==current){const source=parent.getAttribute('data-ui-text')||sourceOf(trim);if(!knownUI(source)||TITLES.has(source))return;record={source,last:current,leading:current.slice(0,current.indexOf(trim)),trailing:current.slice(current.indexOf(trim)+trim.length)};records.set(node,record)}const next=record.leading+systemText(record.source,language)+record.trailing;if(next!==current){record.last=next;node.nodeValue=next}};
 const element=node=>{if(node.tagName==='OPTION'&&!node.hasAttribute('value'))node.setAttribute('value',node.textContent);if(node.matches?.('input,textarea')){if(!node.closest(activeRoots())||node.closest(SKIP.replace('input,textarea,','')))return}else if(!eligible(node))return;let map=attributes.get(node);if(!map){map=new Map();attributes.set(node,map)}for(const attr of ['placeholder','title','aria-label']){const current=node.getAttribute(attr);if(!current)continue;let record=map.get(attr);if(!record||record.last!==current){const source=sourceOf(current);if(!knownUI(source))continue;record={source,last:current};map.set(attr,record)}const next=systemText(record.source,language);if(next!==current){record.last=next;node.setAttribute(attr,next)}}};
 const scan=root=>{if(root.nodeType===3){textNode(root);return}if(root.nodeType!==1)return;element(root);for(const node of root.querySelectorAll('*'))element(node);const walker=doc.createTreeWalker(root,4);let node;while(node=walker.nextNode())textNode(node)};
 const refreshButtons=()=>{const systemButton=doc.getElementById('systemLanguageOpen'),chatButton=doc.getElementById('chatLanguageOpen'),loginButton=doc.getElementById('entryLanguageOpen');if(systemButton&&systemButton.textContent!==LANGUAGE_NAMES[language][language])systemButton.textContent=LANGUAGE_NAMES[language][language];if(chatButton&&chatButton.textContent!==LANGUAGE_NAMES[language][chatLanguage])chatButton.textContent=LANGUAGE_NAMES[language][chatLanguage];if(field)field.value=language;if(chatField)chatField.value=chatLanguage;if(loginButton){const label=loginButton.querySelector('span');if(label.textContent!==LANGUAGE_NAMES[language][language])label.textContent=LANGUAGE_NAMES[language][language];const name=systemText('System Language',language);if(loginButton.getAttribute('aria-label')!==name)loginButton.setAttribute('aria-label',name)}};
 // Work only on changed text/added nodes, not whole HUD panels every frame.
 const attributeDirty=new Set(),win=doc.defaultView,observerOptions={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']};
 const flush=(full=true)=>{scheduled=false;if(disposed)return;const roots=full?(loginScope?[...doc.querySelectorAll(LOGIN_ROOTS)].filter(root=>!root.parentElement?.closest(LOGIN_ROOTS)):[doc.body]):[...dirty];dirty.clear();const attrs=[...attributeDirty];attributeDirty.clear();observer?.disconnect();try{for(const root of roots)if(root?.isConnected!==false)scan(root);if(!full)for(const node of attrs)if(node.isConnected!==false)element(node);refreshButtons()}finally{observer?.observe(doc.body,observerOptions)}};
 const schedule=root=>{if(root)dirty.add(root);if(!scheduled){scheduled=true;queueMicrotask(()=>{if(scheduled)flush(false)})}};
 const persist=(key,value)=>{try{storage.setItem(key,value);if(status)status.textContent=systemText('Language saved on this device.',language)}catch{if(status)status.textContent=systemText('This browser could not save your language.',language)}};
 function setLanguage(value){if(!LANGUAGE_CODES.includes(value))return false;language=value;doc.documentElement.lang=value;doc.getElementById('settingsDialog')?.setAttribute('dir','ltr');persist('tzg-language-v1',value);dirty.clear();flush();selections?.sync();return true}
 function setChatLanguage(value){if(!LANGUAGE_CODES.includes(value))return false;chatLanguage=value;doc.dispatchEvent(new (doc.defaultView?.Event||Event)('tzg-chat-translation-reset'));persist('tzg-chat-language-v1',value);refreshButtons();return true}
 let closePicker;function choose(kind,login=false){closePicker?.();const owner=doc.getElementById(login?'entryLanguageOpen':kind==='system'?'systemLanguageOpen':'chatLanguageOpen');const menu=openChoiceMenu(doc,{owner,title:systemText(kind==='system'?'System Language':'Chat Translation Language',language),selected:kind==='system'?language:chatLanguage,choices:LANGUAGE_CODES.map(code=>({value:code,label:login?LANGUAGE_NAMES[code][code]:LANGUAGE_NAMES[language][code]})),onChoose:code=>kind==='system'?setLanguage(code):setChatLanguage(code)});menu.root.classList.add('languageChoiceOverlay');if(login){menu.root.classList.add('loginLanguageChoice');loginPicker=menu;}menu.root.querySelector('.gameSelectionOptions').classList.add('languageChoiceOptions');for(const button of menu.root.querySelectorAll('[data-value]'))button.dataset.language=button.dataset.value;closePicker=menu.close}
 function bindLogin(root){let button=root.querySelector('#entryLanguageOpen');if(!button){button=doc.createElement('button');button.type='button';button.id='entryLanguageOpen';button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg><span></span>';root.append(button)}button.onclick=()=>choose('system',true);if(!loginObserver&&Observer){loginObserver=new Observer(()=>{if(root.hidden&&loginPicker?.root.isConnected){loginPicker.close();loginPicker=null}});loginObserver.observe(root,{attributes:true,attributeFilter:['hidden']})}refreshButtons();if(loginScope)flush();else scan(root)}
 function enterGame(){if(selections)return;loginScope=false;const system=doc.getElementById('systemLanguageOpen'),chat=doc.getElementById('chatLanguageOpen');if(system)system.onclick=()=>choose('system');if(chat)chat.onclick=()=>choose('chat');selections=installSelectionMenus(doc);setLanguage(language)}

 doc.getElementById('showChatTranslationButton')?.addEventListener('change',()=>{if(!doc.getElementById('showChatTranslationButton').checked)doc.dispatchEvent(new (doc.defaultView?.Event||Event)('tzg-chat-translation-reset'))});
 const Observer=win?.MutationObserver||globalThis.MutationObserver;if(observe&&Observer){observer=new Observer(changes=>{for(const change of changes){
  if(change.type==='childList'){for(const node of change.addedNodes){if(node.nodeType===3){if(records.get(node)?.last!==node.nodeValue&&eligible(node.parentElement))schedule(node)}else if(node.nodeType===1&&(eligible(node)||node.matches(activeRoots())||node.querySelector(activeRoots())))schedule(node)}}
  else if(change.type==='characterData'){if(records.get(change.target)?.last!==change.target.nodeValue&&eligible(change.target.parentElement))schedule(change.target)}
  else if(change.target.matches?.('input,textarea')||eligible(change.target)){attributeDirty.add(change.target);schedule()}
 }});observer.observe(doc.body,observerOptions)}
 function write(node,source){
  const prior=records.get(node.firstChild)
  if(prior?.source===source&&prior.last===node.textContent&&prior.language===language)return
  const value=systemText(source,language)
  if(node.textContent!==value)node.textContent=value
  if(node.firstChild?.nodeType===3)records.set(node.firstChild,{source,last:value,language,leading:'',trailing:''})
 }
 const controller={write,setLanguage,setChatLanguage,flush,bindLogin,enterGame,get language(){return language},get chatLanguage(){return chatLanguage},dispose(){disposed=true;mountedLocales.delete(doc);observer?.disconnect();loginObserver?.disconnect();selections?.dispose();closePicker?.()}};mountedLocales.set(doc,controller);if(loginOnly)setLanguage(language);else enterGame();return controller;
}
