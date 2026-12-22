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
const ROOTS='#homeExperiment,#homeExperimentFade,.homePlayTransition,#travelScreen,#startupIntro,#multiplayerLobby,.awardHud,.achievementToast,.imageViewer,.desktopHelp,#debugWindow,#boot,#rotatePrompt,#fatal,#missionPanel,#beginnerTutorial,#navInfo,#toast,#jumpStatus,#warpOverlay,#shipPanel,#shipStatusPanel,#exploreStatus,#exploreControls,#restoreInterface,#location,#launchCountdown,#walkHint,#walkHelp,#wallet,#miningHint,#vitals,#flightGauge,#flightPad,#flightRight,#freeCameraSpeed,#orbitZoom,#earthWeather,.gameSelectionDialog,.voicePlayer,dialog,#touchControls,#flightMode,#mapDialog,#routeDialog,#tourDialog,#placesDialog,#warpConfirmDialog,#targetPanel,#desktopControls,.emojiPicker,#settingsDialog,#helpDialog,#hudDialog,#utilityMenu,#accountGate,#accountDialog,#inventoryDialog,#craftingDialog,#tradeDialog,#friendsPanel,#globalChat,#chatPlayerProfile,#messageEditor,#photoLibrary,#chatPhotoLibrary,#friendsPhotoLibrary,#messagePhotoLibrary,#avatarCropPanel,.chatActionDialog,#gameTop,#walkTouch,#surfacePanel,#gearBar,#bodyReadout,.messageActionPopup';
const SKIP='script,style,canvas,svg,code,pre,#retiredControls,input,textarea,[translate=no],.noTranslate,#systemLanguageOpen,#chatLanguageOpen,#entryLanguageOpen,.languageChoiceOptions,.gameSelectTrigger,.homeName,.homeId,.homeBalance,.ServerNameText,.multiplayerRosterIdentity strong,.multiplayerServerDetails h3,.homeIdentity strong,#languageStatus,.chatMessage,.friendMessage,.conversationPreview,.conversationCard strong,.friendCard strong,.friendCard small,.friendCard p,.roomDetailsContent>h3,#chatProfileName,#chatProfileUsername,#chatProfileBio,#chatProfileJoined,#accountHeading,#accountUsernameText,#accountGreeting,#moderationReason,#moderationDate,#accountBalances,#accountUserEmail,#accountUserId,#accountInfoUsername,#accountJoinedDate,#accountInfoJoined,#accountProgressSummary,#accountCurrencySummary,#accountInventoryCount,#accountSessionCount,#accountBlockCount,#accountSecurityDetail .accountSessionRow,#accountDataDetail,#bodyName,#brand,#catalog b,#selection h2,#targetName,.bodyLabel,#targetTitle,#debugTelemetry,#debugLogs,#debugAccountsList,#debugAccountIdentity,#debugAccountHistory,#debugReportsList,#debugMessageLogsList,#selection p,.friendRoomHead h3,.friendRoomHead p,.gifGrid,.voiceTranscript';
const TITLES=new Set(['The Zero Gravity','The Zero Gravity - Web','THE ZERO GRAVITY · WEB','WEB EDITION','The Zero Gravity – Web']);
export const LANGUAGE_NAMES={en:{en:'English',my:'Burmese',fr:'French',ja:'Japanese',th:'Thai'},my:{en:'အင်္ဂလိပ်',my:'မြန်မာ',fr:'ပြင်သစ်',ja:'ဂျပန်',th:'ထိုင်း'},fr:{en:'Anglais',my:'Birman',fr:'Français',ja:'Japonais',th:'Thaï'},ja:{en:'英語',my:'ビルマ語',fr:'フランス語',ja:'日本語',th:'タイ語'},th:{en:'อังกฤษ',my:'พม่า',fr:'ฝรั่งเศส',ja:'ญี่ปุ่น',th:'ไทย'}};
const UI_PREFIXES=['Friends ·','Joined:','Ready ·','Preparing ·','Entering','Leaving','Next reward:','Host ·','Server:'];
const TRAVEL=/^(Entering|Leaving) (.+?)(\.{3}|…)?$/;
const DAY=/^Day (\d+)( is ready now\.)?$/;
const CYCLE=/^(\d+)-Day Cycle$/;
const STEP=/^Getting started (\d+) \/ (\d+)$/;
const NUMBERED=/^(\d+\. )(.+)$/;
const knownUI=text=>UI_STRINGS.has(text)||UI_PREFIXES.some(prefix=>text.startsWith(prefix+' '))||DAY.test(text)||CYCLE.test(text)||STEP.test(text)||UI_STRINGS.has(text.match(NUMBERED)?.[2]);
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
 const numbered=text.match(NUMBERED);if(numbered&&Object.hasOwn(dictionary,numbered[2]))return numbered[1]+dictionary[numbered[2]];
 for(const prefix of UI_PREFIXES)if(text.startsWith(prefix+' ')&&dictionary[prefix])return dictionary[prefix]+text.slice(prefix.length);
 return text;
}
const mountedLocales=new WeakMap(),LOGIN_ROOTS='#accountGate,#boot,#startupIntro,#rotatePrompt,#fatal,.loginLanguageChoice,.signupSelection';
export function installLoginLocalization(root){const controller=installLocalization(root.ownerDocument,{loginOnly:true});controller.bindLogin(root);return controller}
export function installLocalization(doc,{storage,observe=true,loginOnly=false}={}){
 const existing=mountedLocales.get(doc);if(existing){if(!loginOnly)existing.enterGame();return existing}
 if(!storage)try{storage=doc.defaultView?.localStorage||globalThis.localStorage}catch{}
 let loginScope=loginOnly,selections=null,loginObserver,loginPicker;
 const activeRoots=()=>loginScope?LOGIN_ROOTS:ROOTS;
 let language='en',chatLanguage='en',scheduled=false,disposed=false,observer,frame=0;try{language=storage.getItem('tzg-language-v1')||'en';chatLanguage=storage.getItem('tzg-chat-language-v1')||'en'}catch{}if(!LANGUAGE_CODES.includes(language))language='en';if(!LANGUAGE_CODES.includes(chatLanguage))chatLanguage='en';
 const records=new WeakMap(),attributes=new WeakMap(),reverse=new Map(),dirty=new Set();for(const dictionary of [MYANMAR_UI,...Object.values(OFFLINE_UI)])for(const [source,value]of Object.entries(dictionary)){UI_STRINGS.add(source);reverse.set(value,source)}
 const field=doc.getElementById('gameLanguage'),chatField=doc.getElementById('chatTranslationLanguage'),status=doc.getElementById('languageStatus');
 const eligible=node=>node?.closest?.(activeRoots())&&(node.closest('[data-ui-text]')||!node.closest(SKIP));
 const sourceOf=text=>UI_STRINGS.has(text)?text:reverse.get(text)||text;
 const textNode=node=>{const parent=node.parentElement;if(!eligible(parent))return;const current=node.nodeValue||'',trim=current.trim();let record=records.get(node);if(!record||record.last!==current){const source=parent.getAttribute('data-ui-text')||sourceOf(trim);if(!knownUI(source)||TITLES.has(source))return;record={source,last:current,leading:current.slice(0,current.indexOf(trim)),trailing:current.slice(current.indexOf(trim)+trim.length)};records.set(node,record)}const next=record.leading+systemText(record.source,language)+record.trailing;if(next!==current){record.last=next;node.nodeValue=next}};
 const element=node=>{if(node.tagName==='OPTION'&&!node.hasAttribute('value'))node.setAttribute('value',node.textContent);if(node.matches?.('input,textarea')){if(!node.closest(activeRoots())||node.closest(SKIP.replace('input,textarea,','')))return}else if(!eligible(node))return;let map=attributes.get(node);if(!map){map=new Map();attributes.set(node,map)}for(const attr of ['placeholder','title','aria-label']){const current=node.getAttribute(attr);if(!current)continue;let record=map.get(attr);if(!record||record.last!==current){const source=sourceOf(current);if(!knownUI(source))continue;record={source,last:current};map.set(attr,record)}const next=systemText(record.source,language);if(next!==current){record.last=next;node.setAttribute(attr,next)}}};
 const scan=root=>{if(root.nodeType===3){textNode(root);return}if(root.nodeType!==1)return;element(root);for(const node of root.querySelectorAll('*'))element(node);const walker=doc.createTreeWalker(root,4);let node;while(node=walker.nextNode())textNode(node)};
 const refreshButtons=()=>{const systemButton=doc.getElementById('systemLanguageOpen'),chatButton=doc.getElementById('chatLanguageOpen'),loginButton=doc.getElementById('entryLanguageOpen');if(systemButton&&systemButton.textContent!==LANGUAGE_NAMES[language][language])systemButton.textContent=LANGUAGE_NAMES[language][language];if(chatButton&&chatButton.textContent!==LANGUAGE_NAMES[language][chatLanguage])chatButton.textContent=LANGUAGE_NAMES[language][chatLanguage];if(field)field.value=language;if(chatField)chatField.value=chatLanguage;if(loginButton){const label=loginButton.querySelector('span');if(label.textContent!==LANGUAGE_NAMES[language][language])label.textContent=LANGUAGE_NAMES[language][language];const name=systemText('System Language',language);if(loginButton.getAttribute('aria-label')!==name)loginButton.setAttribute('aria-label',name)}};
 // Work only on changed text/added nodes, not whole HUD panels every frame.
 const attributeDirty=new Set(),win=doc.defaultView,observerOptions={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']};
 const flush=(full=true)=>{if(frame)win?.cancelAnimationFrame?.(frame);frame=0;scheduled=false;if(disposed)return;const roots=full?(loginScope?[...doc.querySelectorAll(LOGIN_ROOTS)].filter(root=>!root.parentElement?.closest(LOGIN_ROOTS)):[doc.body]):[...dirty];dirty.clear();const attrs=[...attributeDirty];attributeDirty.clear();observer?.disconnect();try{for(const root of roots)if(root?.isConnected!==false)scan(root);if(!full)for(const node of attrs)if(node.isConnected!==false)element(node);refreshButtons()}finally{observer?.observe(doc.body,observerOptions)}};
 const schedule=root=>{if(root)dirty.add(root);if(!scheduled){scheduled=true;if(win?.requestAnimationFrame)frame=win.requestAnimationFrame(()=>flush(false));else queueMicrotask(()=>{if(scheduled)flush(false)})}};
 const persist=(key,value)=>{try{storage.setItem(key,value);if(status)status.textContent=systemText('Language saved on this device.',language)}catch{if(status)status.textContent=systemText('This browser could not save your language.',language)}};
 function setLanguage(value){if(!LANGUAGE_CODES.includes(value))return false;language=value;doc.documentElement.lang=value;doc.getElementById('settingsDialog')?.setAttribute('dir','ltr');persist('tzg-language-v1',value);dirty.clear();flush();return true}
 function setChatLanguage(value){if(!LANGUAGE_CODES.includes(value))return false;chatLanguage=value;doc.dispatchEvent(new (doc.defaultView?.Event||Event)('tzg-chat-translation-reset'));persist('tzg-chat-language-v1',value);refreshButtons();return true}
 let closePicker;function choose(kind,login=false){closePicker?.();const owner=doc.getElementById(login?'entryLanguageOpen':kind==='system'?'systemLanguageOpen':'chatLanguageOpen');const menu=openChoiceMenu(doc,{owner,title:systemText(kind==='system'?'System Language':'Chat Translation Language',language),selected:kind==='system'?language:chatLanguage,choices:LANGUAGE_CODES.map(code=>({value:code,label:login?LANGUAGE_NAMES[code][code]:LANGUAGE_NAMES[language][code]})),onChoose:code=>kind==='system'?setLanguage(code):setChatLanguage(code)});menu.root.classList.add('languageChoiceOverlay');if(login){menu.root.classList.add('loginLanguageChoice');loginPicker=menu;}menu.root.querySelector('.gameSelectionOptions').classList.add('languageChoiceOptions');for(const button of menu.root.querySelectorAll('[data-value]'))button.dataset.language=button.dataset.value;closePicker=menu.close}
 function bindLogin(root){let button=root.querySelector('#entryLanguageOpen');if(!button){button=doc.createElement('button');button.type='button';button.id='entryLanguageOpen';button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg><span></span>';root.append(button)}button.onclick=()=>choose('system',true);if(!loginObserver&&Observer){loginObserver=new Observer(()=>{if(root.hidden&&loginPicker?.root.isConnected){loginPicker.close();loginPicker=null}});loginObserver.observe(root,{attributes:true,attributeFilter:['hidden']})}refreshButtons();if(loginScope)flush();else scan(root)}
 function enterGame(){if(selections)return;loginScope=false;const system=doc.getElementById('systemLanguageOpen'),chat=doc.getElementById('chatLanguageOpen');if(system)system.onclick=()=>choose('system');if(chat)chat.onclick=()=>choose('chat');selections=installSelectionMenus(doc);setLanguage(language);selections.sync()}

 doc.getElementById('showChatTranslationButton')?.addEventListener('change',()=>{if(!doc.getElementById('showChatTranslationButton').checked)doc.dispatchEvent(new (doc.defaultView?.Event||Event)('tzg-chat-translation-reset'))});
 const Observer=win?.MutationObserver||globalThis.MutationObserver;if(observe&&Observer){observer=new Observer(changes=>{for(const change of changes){
  if(change.type==='childList'){for(const node of change.addedNodes){if(node.nodeType===3){if(eligible(node.parentElement))schedule(node)}else if(node.nodeType===1&&(eligible(node)||node.matches(activeRoots())||node.querySelector(activeRoots())))schedule(node)}}
  else if(change.type==='characterData'){if(eligible(change.target.parentElement))schedule(change.target)}
  else if(change.target.matches?.('input,textarea')||eligible(change.target)){attributeDirty.add(change.target);schedule()}
 }});observer.observe(doc.body,observerOptions)}
 const controller={setLanguage,setChatLanguage,flush,bindLogin,enterGame,get language(){return language},get chatLanguage(){return chatLanguage},dispose(){disposed=true;mountedLocales.delete(doc);if(frame)win?.cancelAnimationFrame?.(frame);observer?.disconnect();loginObserver?.disconnect();selections?.dispose();closePicker?.()}};mountedLocales.set(doc,controller);if(loginOnly)setLanguage(language);else enterGame();return controller;
}
