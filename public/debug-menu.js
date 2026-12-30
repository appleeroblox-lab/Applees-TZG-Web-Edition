import {installNetworkDiagnostics} from './network-diagnostics.js?v=331';
import {installDebugAnnouncements} from './debug-announcements.js?v=310';
import {dragPanel} from './panel-drag.js';
import {DeveloperEvents} from './developer-events.js?v=218';
import{DebugVerified}from'./debug-verified.js?v=187';
import {DebugMessageLogs} from './debug-message-logs.js?v=96';
import {setVerifiedName} from './identity-ui.js?v=91';
import {DebugModeration} from './debug-moderation.js?v=188';
const $=id=>document.getElementById(id);
export class DebugMenu{
 constructor({performanceChange=()=>{},closeSettings,clearInputs,snapshot,execute,destroyShip,authorization=null,eventContext=()=>({}),request=(...args)=>fetch(...args)}){this.authorization=authorization;this.snapshot=snapshot;this.execute=execute;this.request=request;this.logs=[];this.active=false;this.revision=0;this.elapsed=0;this.resizeDrag=null;this.pageKey=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 const root=document.createElement('section');root.id='debugWindow';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','Debug Menu');root.setAttribute('aria-modal','false');root.innerHTML=`<div id="debugDrag"><strong>Debug Menu</strong><button id="debugClose" type="button" aria-label="Close debug menu">✕</button></div><form id="debugAuth"><h2 id="debugAuthTitle">Authorization required</h2><p id="debugAuthHelp">Checking developer access…</p><label id="debugEmailRow" hidden>Developer email<input id="debugEmail" type="email" maxlength="254" autocomplete="username" spellcheck="false"></label><label><span id="debugCodeLabel">Authorization Code</span><input id="debugCode" type="password" minlength="12" maxlength="128" autocomplete="off" required spellcheck="false"></label><label id="debugConfirmRow" hidden>Confirm Code<input id="debugConfirm" type="password" minlength="12" maxlength="128" autocomplete="off" spellcheck="false"></label><p id="debugAuthStatus" role="status"></p><button id="debugUnlock" type="submit" disabled>Unlock Debug Menu</button></form><div id="debugContent" hidden><nav aria-label="Debug pages"><button id="debugConsoleTab" type="button" aria-pressed="true">Debug Console</button><button id="debugDeveloperTab" type="button" aria-pressed="false">Developer Panel</button><button id="debugSignOut" type="button" hidden>Sign out</button></nav><main><section id="debugConsolePage"><h2>Debug Console</h2><pre id="debugTelemetry"></pre><div id="debugLogs" role="log" aria-label="Debug messages"></div><button id="debugClear" type="button">Clear console</button></section><section id="debugDeveloperPage" hidden><h2>Developer Panel</h2><p>Local commands affect this player. Use Events to choose Local or Global.</p><form id="debugCurrencyForm"><label>Currency<select id="debugCurrency"><option value="FP">FlightPoints (FP)</option><option value="RC">RocketCoins (RC)</option></select></label><label>Amount<input id="debugAmount" type="number" min="1" max="1000000000" step="1" value="1000" required></label><button type="submit">Give currency</button></form><form id="debugCommandForm"><label>Admin command<input id="debugCommand" placeholder="give currency FP 1000" maxlength="180" autocomplete="off" spellcheck="false" required></label><button type="submit">Run command</button></form><p id="debugCommandStatus" role="status"></p><details><summary>Commands</summary><pre>give currency FP 1000\nset currency RC 50\ngive item concrete-gray 25\nteleport "Proxima b"\nweather Rain\ntime 12\ndaycycle off\nbiome desert\ncamera orbit\ngraphics low\nspeed 100\nposition · performance · locate\nstatus · stop · save · help · events</pre></details><div class="debugActions"><button type="button" data-debug-command="weather Rain">Rain</button><button type="button" data-debug-command="weather Clear">Clear</button><button type="button" data-debug-command="time 12">Noon</button><button type="button" data-debug-command="performance">Performance</button></div><div class="debugActions"><button id="debugStop" type="button">Stop ship</button><button id="debugSave" type="button">Save flight</button></div><section id="debugAccounts" hidden><h3>PlayerDatas · All accounts</h3><p>Developer-only account directory. Passwords cannot be viewed.</p><form id="debugAccountsSearchForm"><label>Search display name, email or User ID<input id="debugAccountsSearch" maxlength="100" autocomplete="off"></label><button type="submit">Search / Refresh</button></form><p id="debugGuestTotals" role="status">Total guests: loading…</p><p id="debugAccountsStatus" role="status"></p><div id="debugAccountsList"></div><div id="debugAccountsTools"><button id="debugAccountsPrev" type="button">Previous</button><button id="debugAccountsNext" type="button">Next</button></div></section></section></main></div><button id="debugResize" type="button" aria-label="Resize debug panel" title="Drag to resize">◢</button>`;document.body.append(root);const inner=document.createElement('div');inner.id='debugInner';for(const child of [...root.children])if(child.id!=='debugResize')inner.append(child);root.prepend(inner);this.root=root;this.inner=inner;this.authRoot=document.createElement('section');this.authRoot.id='debugAuthorization';this.authRoot.hidden=true;this.authRoot.setAttribute('role','dialog');this.authRoot.setAttribute('aria-modal','false');this.authRoot.setAttribute('aria-label','Access Authorization');this.authRoot.innerHTML='<div class=authorizationHead><h2>Access Authorization</h2><button type=button aria-label=Close>✕</button></div>';this.authRoot.append($('debugAuth'));document.body.append(this.authRoot);const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>this.close();const authActions=document.createElement('div');authActions.className='authorizationActions';authActions.append(cancel,$('debugUnlock'));$('debugAuth').append(authActions);this.authRoot.querySelector('button').onclick=()=>this.close();this.authRoot.addEventListener('keydown',e=>{if(e.key==='Escape')this.close();e.stopPropagation()});this.authRoot.addEventListener('focusin',clearInputs);if(authorization)this.clearAnnouncements=installDebugAnnouncements(this);this.events=new DeveloperEvents(this,eventContext);const eventPage=document.createElement('section');eventPage.id='debugEventsPage';eventPage.hidden=true;this.events.root.hidden=false;eventPage.append(this.events.root);root.querySelector('main').append(eventPage);const eventTab=document.createElement('button');eventTab.id='debugEventsTab';eventTab.type='button';eventTab.textContent='Events';eventTab.setAttribute('aria-pressed','false');eventTab.onclick=()=>this.tab('events');root.querySelector('#debugContent nav').insertBefore(eventTab,$('debugSignOut'));$('debugEventsOpen').textContent='Open Events';$('debugEventsOpen').onclick=()=>this.tab('events');const warpPicker=document.createElement('button');warpPicker.type='button';warpPicker.className='debugWarpPicker';warpPicker.textContent='Debug Warp · Choose in Universe Map';warpPicker.onclick=()=>{this.events.kind.value='warp';this.events.renderChoices();this.tab('events');this.events.picker.click()};$('debugCommandForm').after(warpPicker);const online=document.createElement('span');online.id='debugOnlinePlayers';online.textContent='Onlines: —';$('debugDrag').insertBefore(online,$('debugClose'));root.classList.add('debugDashboard');const badge=document.createElement('span');badge.className='debugDeveloperBadge';badge.textContent='Developer Only';$('debugDrag').insertBefore(badge,$('debugOnlinePlayers'));const statistics=document.createElement('section');statistics.id='debugStatistics';const statisticsTitle=document.createElement('h3');statisticsTitle.textContent='Player Statistics';this.statisticsText=document.createElement('p');this.statisticsText.textContent='Open this page to load statistics.';statistics.append(statisticsTitle,this.statisticsText);$('debugDeveloperPage').append(statistics);this.moderation=new DebugModeration(this);this.messageLogs=new DebugMessageLogs(this);this.verifiedAccounts=new DebugVerified(this);
 this.perf=new PerformanceTest(this,performanceChange);
 installNetworkDiagnostics(this,root);
 const webhookTab=document.createElement('button');
 webhookTab.type='button';webhookTab.id='debugWebhookTab';webhookTab.textContent='Webhook';
 webhookTab.hidden=!authorization;webhookTab.onclick=()=>this.tab('webhook');
 root.querySelector('nav').append(webhookTab);
 const webhookPage=document.createElement('section');
 webhookPage.id='debugWebhookPage';webhookPage.hidden=true;
 $('debugDeveloperPage').after(webhookPage);
 const webhook=document.createElement('form');
 webhook.className='debugCommandCard';
 const webhookOptions=[
  ['member','Member sign-ins'],['guest','Guest entries'],['browser','Browser family'],['device','Device category'],
  ['utc','Timestamp'],['account','Player name and public ID'],['currency','Currency balances'],
  ['progress','XP and level'],['ip','Member sign-in IP address'],
 ];
 const switches=webhookOptions.map(([name,label])=>
  `<div class="webhookSwitchRow"><span id="webhook-${name}">${label}</span><button type="button" name="${name}" role="switch" class="webhookSwitch" aria-labelledby="webhook-${name}" aria-checked="${name!=='ip'}"></button></div>`
 ).join('');
 webhook.innerHTML=`<h3>Discord alerts</h3><label>Replace webhook URL <input type="password" maxlength="300" autocomplete="off" spellcheck="false" autocapitalize="off"></label><label>Embed color <input name="color" type="color" value="#3498db"></label><fieldset><legend>Send</legend>${switches}</fieldset><div class="debugActions"><button type="submit">Save</button><button type="button" data-test disabled>Send test</button><button type="button" data-remove disabled>Remove webhook</button></div><p role="status"></p>`;
 const webhookURL=webhook.querySelector('input[type=password]');
 this.webhookURL=webhookURL;
 this.webhookStatus=webhook.querySelector('[role=status]');
 this.webhookButtons=[...webhook.querySelectorAll('.debugActions button')];
 this.webhookSettings=[...webhook.querySelectorAll('input[name], button[role=switch]')];
 for(const input of this.webhookSettings){
  if(input.type==='button')input.onclick=()=>input.setAttribute('aria-checked',String(input.getAttribute('aria-checked')!=='true'));
 }
 webhook.onsubmit=e=>{
  e.preventDefault();
  const url=webhookURL.value.trim();
  webhookURL.value='';
  const settings=Object.fromEntries(this.webhookSettings.map(input=>[input.name,input.type==='button'?input.getAttribute('aria-checked')==='true':input.value]));
  this.updateWebhook('save',url,settings);
 };
 webhook.querySelector('[data-remove]').onclick=()=>this.updateWebhook('remove');
 webhook.querySelector('[data-test]').onclick=()=>this.updateWebhook('test');
 webhookPage.append(webhook);
 if(destroyShip){
  const options=document.createElement('section'),heading=document.createElement('h3'),destroy=document.createElement('button');
  options.className='debugCommandCard';heading.textContent='Developer Options';
  destroy.id='debugDestroyShip';destroy.type='button';destroy.textContent='Destroy Ship';
  destroy.onclick=()=>{
   if(!this.active||this.root.hidden||this.page!=='developer'||this.running)return;
   destroyShip();
  };
  options.append(heading,destroy);$('debugDeveloperPage').append(options);
 }
 const experimental=document.createElement('section');experimental.id='debugExperimental';const title=document.createElement('h3');title.textContent='Experimental';const description=document.createElement('p');description.textContent='Isolated spherical terrain test. Authorized debug travel costs 0 FP / 0 RC. Normal progression is paused.';experimental.append(title,description);const controls=document.createElement('div');controls.className='debugActions';for(const [action,label]of [['system','Warp to Experimental System'],['planet','Warp to Sphere Test'],['surface','Warp to Planet Surface'],['orbit','Warp to Planet Orbit'],['return','Return to Previous System'],['gravity','Toggle Gravity Vectors'],['coordinates','Show Planet Coordinates'],['chunks','Show Active Terrain Chunks'],['regenerate','Regenerate Test Terrain']]){const button=document.createElement('button');button.type='button';button.dataset.debugCommand='experimental '+action;button.textContent=label;controls.append(button)}experimental.append(controls);$('debugDeveloperPage').append(experimental);
 root.querySelectorAll('[data-debug-command]').forEach(button=>button.onclick=()=>this.run(button.dataset.debugCommand));$('debugMenuBtn').onclick=()=>{closeSettings();this.open()};$('debugClose').onclick=()=>this.close();root.addEventListener('focusin',clearInputs);root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();this.close()}e.stopPropagation()});
 $('debugSignOut').onclick=async()=>{++this.revision;this.active=false;await this.api('logout',{}).catch(()=>{});await this.open()};$('debugAccountsSearchForm').onsubmit=e=>{e.preventDefault();this.accountsOffset=0;this.loadAccounts()};$('debugAccountsPrev').onclick=()=>{this.accountsOffset=Math.max(0,(this.accountsOffset||0)-50);this.loadAccounts()};$('debugAccountsNext').onclick=()=>{this.accountsOffset=(this.accountsOffset||0)+50;this.loadAccounts()};$('debugAuth').onsubmit=e=>{e.preventDefault();this.unlock()};$('debugConsoleTab').onclick=()=>this.tab(false);$('debugDeveloperTab').onclick=()=>this.tab(true);$('debugClear').onclick=()=>{this.logs=[];this.renderLogs()};$('debugCommandForm').onsubmit=e=>{e.preventDefault();this.run($('debugCommand').value)};$('debugCurrencyForm').onsubmit=e=>{e.preventDefault();this.run('give currency '+$('debugCurrency').value+' '+$('debugAmount').value)};$('debugStop').onclick=()=>this.run('stop');$('debugSave').onclick=()=>this.run('save');
 const handle=$('debugDrag');
 const panelDrag=this.panelDrag=dragPanel(handle,root,{direct:true,onEnd:(x,y)=>{
  root.style.left=x+'px';root.style.top=y+'px';root.style.right='auto';root.style.transform='none';
  if(this.logsPending)this.renderLogs();
 },blocked:()=>!!this.resizeDrag});
 addEventListener('resize',()=>{if(!root.hidden){const r=root.getBoundingClientRect();this.position(r.left,r.top);if(root.style.height)this.size(r.width,r.height)}});
 const resize=$('debugResize');resize.onpointerdown=e=>{if(e.button>0||this.resizeDrag||panelDrag.active)return;const r=root.getBoundingClientRect();this.position(r.left,r.top);this.resizeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,width:r.width,height:r.height};resize.setPointerCapture?.(e.pointerId);e.preventDefault()};resize.onpointermove=e=>{const r=this.resizeDrag;if(r?.id!==e.pointerId)return;this.size(r.width+e.clientX-r.x,r.height+e.clientY-r.y)};resize.onpointerup=resize.onpointercancel=resize.onlostpointercapture=e=>{if(this.resizeDrag?.id===e.pointerId)this.resizeDrag=null};resize.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;const r=root.getBoundingClientRect(),step=e.shiftKey?40:16;e.preventDefault();this.size(r.width+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),r.height+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0))};
 addEventListener('pagehide',()=>{++this.revision;this.active=false;this.root.hidden=true;this.api('logout',{pageExit:true},true).catch(()=>{})});
 addEventListener('error',e=>this.log('error',String(e.message||'Runtime error')));addEventListener('unhandledrejection',()=>this.log('error','An asynchronous operation failed.'));addEventListener('tzg-chat-report-sent',()=>{if(this.active)this.moderation.poll()});this.log('info','Debug console ready. Admin commands require server authorization.');
 }
 styleDashboard(){
  if(this.root.dataset.referenceLayout)return;
  this.root.dataset.referenceLayout='true';
  const icon=(name)=>{const paths={terminal:'M4 5h16v14H4z M7 9l3 3-3 3 M13 15h4',build:'M14 5a5 5 0 0 0-6 6L3 16l5 5 5-5a5 5 0 0 0 6-6l-4 3-3-3z',calendar_month:'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5 M8 14h2 M14 14h2 M8 18h2',group:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M16 11a3 3 0 1 0 0-6 M2 20v-3c0-4 12-4 12 0v3 M16 14c4 0 6 1 6 3v3',flag:'M5 21V3 M5 4h14l-3 4 3 4H5',verified_user:'M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6z M8 12l3 3 5-6',chat:'M3 4h18v13H9l-6 4z',logout:'M10 3H3v18h7 M8 12h13 M16 7l5 5-5 5',code:'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18',bar_chart:'M4 20V12h3v8 M11 20V7h3v13 M18 20V3h3v17'};const wrap=document.createElement('span');wrap.className='debugIcon';wrap.setAttribute('aria-hidden','true');wrap.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';return wrap};
  const icons={debugConsoleTab:'terminal',debugDeveloperTab:'build',debugPerformanceTab:'bar_chart',debugEventsTab:'calendar_month',debugAccountsTab:'group',debugVerifiedTab:'verified_user',debugMessageLogsTab:'chat',debugSignOut:'logout'};
  for(const [id,name]of Object.entries(icons)){const button=$(id);if(button)button.prepend(icon(name))}
  $('debugDrag').querySelector('strong').prepend(icon('code'));
  const form=$('debugCommandForm'),label=form.querySelector('label'),input=$('debugCommand');
  const title=document.createElement('h3');title.textContent='Admin Command';title.prepend(icon('terminal'));
  input.setAttribute('aria-label','Admin command');label.replaceWith(title);form.insertBefore(input,form.querySelector('button'));
  const commands=document.createElement('section');commands.className='debugCommandCard';
  const heading=document.createElement('h3');heading.textContent='Commands';heading.prepend(icon('code'));commands.append(heading);
  for(const row of [...$('debugDeveloperPage').querySelectorAll('.debugActions')])commands.append(row);
  commands.querySelector('.debugActions:last-child').append($('debugEventsOpen'));
  form.parentElement.insertBefore(commands,$('debugStatistics'));
  const help=$('debugDeveloperPage').querySelector('details');if(help)commands.append(help);
  $('debugStatistics').querySelector('h3').prepend(icon('bar_chart'));
  $('debugAuthHelp').classList.add('authorizationSubtitle');
  const card=document.createElement('div');card.className='authorizationCard';
  const head=this.authRoot.querySelector('.authorizationHead');card.append(head,$('debugAuth'));this.authRoot.append(card);
  const move=(x,y)=>{const r=card.getBoundingClientRect();card.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';card.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px';card.style.transform='none'};
  dragPanel(head,card,{margin:8,direct:true,onEnd:(x,y)=>{
   card.style.left=x+'px';card.style.top=y+'px';card.style.transform='none';
  }});
  addEventListener('resize',()=>{if(!this.authRoot.hidden&&card.style.left){const r=card.getBoundingClientRect();move(r.left,r.top)}});
 }
 scaleContent(){this.styleDashboard();this.inner.style.transform='none';this.inner.style.width='100%';this.inner.style.height='100%'}
 owns(target){return !!target&&(this.root.contains(target)||this.authRoot.contains(target))}
 typing(){return this.owns(document.activeElement)&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)}
 size(width,height){const r=this.root.getBoundingClientRect(),maxWidth=Math.max(1,innerWidth-r.left-12),maxHeight=Math.max(1,innerHeight-r.top-12);this.root.style.maxHeight=maxHeight+'px';this.root.style.width=Math.min(maxWidth,Math.max(Math.min(340,maxWidth),width))+'px';this.root.style.height=Math.min(maxHeight,Math.max(Math.min(220,maxHeight),height))+'px';this.scaleContent()}
 position(x,y){const r=this.root.getBoundingClientRect();this.root.style.left=Math.max(0,Math.min(x,innerWidth-Math.min(r.width,innerWidth)))+'px';this.root.style.top=Math.max(0,Math.min(y,innerHeight-Math.min(r.height,innerHeight)))+'px';this.root.style.right='auto';this.root.style.transform='none'}
 async api(action,data,keepalive=false){if(action==='logout'){this.perf.reset(true);this.clearAnnouncements?.();this.clearAccounts();this.webhookURL.value='';}if(this.authorization)return this.authorization.api(action,data,keepalive);const response=await this.request('/api/debug/'+action,{method:data?'POST':'GET',credentials:'same-origin',keepalive,headers:{'X-Debug-Page':this.pageKey,...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});let result;try{result=await response.json()}catch{throw Error('Developer authorization service is unavailable.')}if(!response.ok)throw Object.assign(Error(result.error||'Authorization failed.'),{status:response.status});return result}
 async open(){if(this.active){this.authRoot.hidden=true;this.root.hidden=false;$('debugAuth').hidden=true;$('debugContent').hidden=false;this.refresh();const r=this.root.getBoundingClientRect();this.position(r.left,r.top);this.moderation.poll();if(this.page==='webhook')this.updateWebhook();return}const rev=++this.revision;this.root.hidden=true;this.authRoot.hidden=false;$('debugAuth').hidden=false;$('debugContent').hidden=true;$('debugCode').value='';$('debugConfirm').value='';$('debugAuthStatus').textContent='';$('debugUnlock').disabled=true;$('debugAuthHelp').textContent='Checking developer access…';try{const status=await this.api('status');if(rev!==this.revision)return;this.setup=!status.configured&&status.setupAllowed;this.supabase=status.provider==='supabase';$('debugAccounts').hidden=!this.supabase;this.moderation.configure(this.supabase);this.messageLogs.configure(this.supabase);this.verifiedAccounts.configure(this.supabase);$('debugEmailRow').hidden=!this.supabase;$('debugEmail').required=this.supabase;$('debugSignOut').hidden=!this.supabase;$('debugCodeLabel').textContent=this.supabase?'Developer password':'Authorization Code';$('debugCode').minLength=this.supabase?1:12;$('debugCode').autocomplete=this.supabase?'current-password':'off';$('debugConfirmRow').hidden=!this.setup;$('debugConfirm').required=this.setup;$('debugAuthTitle').textContent=this.setup?'Set your authorization code':'Access Authorization';$('debugAuthHelp').textContent=this.setup?'Create a unique code with 12–128 characters. Only its salted hash is stored on the server.':this.supabase?'Sign in with the developer account authorized by the project owner. This session stays on this page only.':'Enter your code to open this debug session.';$('debugUnlock').textContent=this.setup?'Create code & open':'Authorize';$('debugUnlock').disabled=!status.configured&&!status.setupAllowed;if($('debugUnlock').disabled)$('debugAuthStatus').textContent='Initial authorization setup is unavailable.';(this.supabase?$('debugEmail'):$('debugCode')).focus();this.scaleContent()}catch(e){if(rev===this.revision){$('debugAuthHelp').textContent='Secure developer access';$('debugAuthStatus').textContent=e.message;this.scaleContent()}}}
 async unlock(){if(this.pending)return;const code=$('debugCode').value,confirm=$('debugConfirm').value,email=$('debugEmail').value.trim();if(this.supabase&&!email){$('debugAuthStatus').textContent='Enter your developer email.';return}if(this.setup&&code!==confirm){$('debugAuthStatus').textContent='Codes do not match.';return}if(code.length<(this.supabase?1:12)||code.length>128){$('debugAuthStatus').textContent='Use 12–128 characters.';return}const rev=this.revision;this.pending=true;$('debugUnlock').disabled=true;$('debugCode').value='';$('debugConfirm').value='';try{await this.api(this.setup?'setup':'login',{code,...(this.supabase?{email}:{})});if(rev!==this.revision){await this.api('logout',{});return}this.active=true;this.authRoot.hidden=true;this.root.hidden=false;$('debugAuth').hidden=true;$('debugContent').hidden=false;this.tab(false);this.scaleContent();this.log('info','Authorized debug session opened.');this.refresh();this.moderation.poll()}catch(e){if(rev===this.revision){$('debugAuthHelp').textContent='Secure developer access';$('debugAuthStatus').textContent=e.message}}finally{this.pending=false;$('debugUnlock').disabled=false}}
 async close(){this.perf.reset(true);++this.revision;this.webhookURL.value='';this.root.hidden=true;this.authRoot.hidden=true;this.resizeDrag=null;$('debugCode').value='';$('debugConfirm').value=''; }
 tab(page,load=true){page=page===true?'developer':page===false?'console':page;if(this.page!==page)this.perf.reset(true);this.page=page;for(const [name,prefix]of [['console','debugConsole'],['developer','debugDeveloper'],['performance','debugPerformance'],['network','debugNetwork'],['events','debugEvents'],['accounts','debugAccounts'],['reports','debugReports'],['messageLogs','debugMessageLogs'],['verified','debugVerified'],['webhook','debugWebhook']]){$(prefix+'Page').hidden=page!==name;$(prefix+'Tab').setAttribute('aria-pressed',String(page===name))}this.refresh();if(page==='developer')this.loadStatistics();if(page==='webhook')this.updateWebhook();else this.webhookURL.value='';if(load&&this.supabase){if(page==='accounts'){this.moderation.selected=null;$('debugAccountDetail').hidden=true;$('debugAccounts').hidden=false;this.loadAccounts()}if(page==='verified')this.verifiedAccounts.load();if(page==='reports')this.moderation.loadReports();if(page==='messageLogs')this.messageLogs.run(()=>this.messageLogs.load())}}
 clearAccounts(){this.moderation.clear();this.messageLogs.clear();this.verifiedAccounts.clear();this.accountsOffset=0;this.accountsRequest=(this.accountsRequest||0)+1;$('debugAccountsList').replaceChildren();$('debugAccountsStatus').textContent=''}
 async loadAccounts(){if(!this.active||!this.supabase)return;const rev=this.revision,id=this.accountsRequest=(this.accountsRequest||0)+1;const offset=this.accountsOffset||0;$('debugAccountsStatus').textContent='Loading accounts…';$('debugAccountsPrev').disabled=true;$('debugAccountsNext').disabled=true;try{const result=await this.api('accounts',{offset,search:$('debugAccountsSearch').value.trim()});const guestTotals=await this.api('guest-totals').catch(()=>null);if(!this.active||rev!==this.revision||id!==this.accountsRequest)return;$('debugGuestTotals').textContent=Number.isSafeInteger(guestTotals?.total_guests)?'Total guests: '+guestTotals.total_guests+' · Online guests: '+guestTotals.online_guests:'Total guests: apply the latest account maintenance SQL';$('debugAccountsList').replaceChildren();for(const account of result.accounts){const row=document.createElement('article');row.className='debugAccountRow';const name=document.createElement('strong');setVerifiedName(name,account.display_name||account.username||'Pending account',account.verified);row.append(name);for(const text of ['User ID: '+account.user_id,'Email: '+(account.email||'—'),'Email confirmed: '+(account.email_confirmed?'Yes':'No')]){const line=document.createElement('span');line.textContent=text;row.append(line)}this.moderation.attachAccount(row,account);$('debugAccountsList').append(row)}$('debugAccountsStatus').textContent=result.total?`${offset+1}–${offset+result.accounts.length} of ${result.total} accounts`:'No accounts found.';$('debugAccountsPrev').disabled=offset===0;$('debugAccountsNext').disabled=offset+50>=result.total;}catch(e){if(rev!==this.revision||id!==this.accountsRequest)return;$('debugAccountsStatus').textContent=e.message;if(e.status===401){this.clearAccounts();this.active=false;await this.open()}}}
 log(level,message){this.logs.push({time:new Date().toLocaleTimeString(),level,message:String(message).slice(0,400)});if(this.logs.length>150)this.logs.shift();if(this.active)this.renderLogs()}
 renderLogs(){
  if(this.panelDrag?.active){this.logsPending=true;return}
  this.logsPending=false;
  const el=$('debugLogs');el.textContent=this.logs.map(row=>`[${row.time}] ${row.level.toUpperCase()} · ${row.message}`).join('\n');el.scrollTop=el.scrollHeight}
 refresh(){if(!this.active||this.root.hidden||this.panelDrag?.active||this.page&&this.page!=='console')return;$('debugTelemetry').textContent=this.snapshot();this.renderLogs()}
 update(dt){this.reportElapsed=(this.reportElapsed||0)+dt;if(this.reportElapsed>=20){this.reportElapsed=0;this.moderation.poll();if(this.active&&!this.root.hidden&&this.page==='developer')this.loadStatistics()}this.elapsed+=dt;if(this.elapsed>=1){this.elapsed=0;this.refresh()}}
 async updateWebhook(action='status',url,settings){
  if(!this.active||!this.supabase||this.webhookBusy)return;
  this.webhookBusy=true;
  const revision=this.revision;
  this.webhookButtons.forEach(button=>{button.disabled=true});
  try{
   const result=await this.api('discord-webhook',{action,url,settings});
   if(revision===this.revision){
    if(action==='test'){this.webhookStatus.textContent='Test message delivered to Discord.';return}
    this.webhookConfigured=result.configured===true;
    for(const input of this.webhookSettings){
     const value=result.settings?.[input.name];
     if(input.type==='button')input.setAttribute('aria-checked',String(input.name==='ip'?value===true:value!==false));
     else input.value=value||'#3498db';
    }
    this.webhookStatus.textContent=this.webhookConfigured?'Webhook configured.':'No webhook configured.';
   }
  }catch(error){
   if(revision===this.revision)this.webhookStatus.textContent=error.status===401?'Developer session expired. Sign in again.':String(error.message||'Could not update the webhook.').replace(/https?:\/\/\S+/g,'[URL hidden]');
  }finally{
   this.webhookBusy=false;
   this.webhookButtons[0].disabled=false;
   this.webhookButtons.slice(1).forEach(button=>{button.disabled=!this.webhookConfigured});
  }
 }
 async loadStatistics(){if(!this.active||!this.supabase||this.loadingStatistics)return;this.loadingStatistics=true;const revision=this.revision;try{const [data,guests]=await Promise.all([this.api('statistics'),this.api('guest-totals').catch(()=>null)]);data.total_guests=guests?.total_guests??data.guest_sessions??0;if(!this.active||revision!==this.revision)return;const labels={active_players:'Online Players',registered_accounts:'Total Accounts',total_guests:'Total Guests'};this.statisticsText.replaceChildren();for(const [key,label]of Object.entries(labels)){const line=document.createElement('p');line.textContent=label+': '+(data[key]??0);this.statisticsText.append(line)}}catch(e){if(revision===this.revision)this.statisticsText.textContent=e.message}finally{this.loadingStatistics=false}}
 async run(text){if(!this.active||this.running)return;if(text.trim().toLowerCase()==='events'){this.tab('events');return}this.running=true;const rev=this.revision;$('debugCommandStatus').textContent='Running…';try{const result=await this.api('command',{command:text});if(rev!==this.revision||!this.active)return;const message=await this.execute(result.command);if(rev!==this.revision||!this.active)return;$('debugCommandStatus').textContent=message;this.log('info',message);this.refresh()}catch(e){if(rev!==this.revision)return;$('debugCommandStatus').textContent=e.message;this.log('error',e.message);if(e.status===401){this.active=false;await this.open()}}finally{this.running=false}}
}


// Session-only diagnostics. Buttons never enter the command or account API.
class PerformanceTest{
 constructor(menu,apply){
  this.menu=menu;this.apply=apply;this.off=new Set();
  const tab=document.createElement('button');
  tab.type='button';tab.id='debugPerformanceTab';tab.textContent='Performance Test';
  tab.setAttribute('aria-pressed','false');tab.onclick=()=>{menu.tab('performance');menu.root.querySelector('main').scrollTop=0};
  $('debugDeveloperTab').after(tab);
  const page=this.page=document.createElement('section');
  page.id='debugPerformancePage';page.hidden=true;
  page.innerHTML=`<h2>Performance Test</h2>
   <div class="perfReadings"><div>FPS<strong>—</strong></div><div>Frame time<strong>—</strong></div><div>FPS change<strong>—</strong></div></div>
   <p>Stay in one spot. Set a baseline, then turn off one item at a time. A positive change means faster frames.</p>
   <div class="perfTools"><button type="button" id="perfBase" disabled>Set baseline</button><button type="button" id="perfRestore">Restore all</button></div>
   <p id="perfStatus"></p><div class="perfList"></div>
   <p>Only this device. Leaving this page restores everything. Server sync, damage and elevator travel stay active.</p>`;
  $('debugDeveloperPage').after(page);
  this.readings=page.querySelectorAll('.perfReadings strong');
  this.controls=new Map();
  for(const [key,title,detail] of [
   ['terrain','Terrain streaming','Pause new chunks after initial loading'],
   ['shadows','Shadows & lighting','Skip shadow maps and neon lights'],
   ['resolution','Render resolution','Off halves the 3D pixel ratio'],
   ['scenery','Trees, rocks & grass','Hide surface decorations'],
   ['cave','Cave geometry','Pause cave meshes and rock shaders'],
   ['ore','Resource models','Pause ore visuals and prompts'],
   ['water','Water','Hide surface water and cave pools'],
   ['holes','Black hole effects','Skip disk rendering and animation'],
   ['weather','Clouds & weather','Pause rain, snow and cloud visuals'],
   ['collision','Walking collisions','Freeze on-foot movement and physics'],
   ['peers','Multiplayer visuals','Skip other players and nameplates'],
   ['map','Minimap','Pause the HUD map and planet map'],
   ['hud','HUD updates','Pause readouts and object labels'],
   ['audio','Sound & music','Pause game audio, excluding voice chat'],
   ['lift','Elevator visuals','Hide the lift model during the test']
  ]){
   const button=document.createElement('button');
   button.type='button';button.setAttribute('role','switch');button.setAttribute('aria-checked','true');
   // Only the control gets the shared 42 x 18 switch styling.
   const row=document.createElement('label');
   row.className='perfRow';
   button.id='perfSwitch-'+key;
   button.setAttribute('aria-label',title);
   row.htmlFor=button.id;
   row.innerHTML='<span>'+title+'<small>'+detail+'</small></span>';
   row.append(button);
   button.onclick=()=>{
    if(!this.allowed())return;
    if(this.base==null&&!this.off.size&&this.fps!=null)this.base=this.fps;
    this.toggle(key,!this.off.has(key));
   };
   this.controls.set(key,button);page.querySelector('.perfList').append(row);
  }
  $('perfBase').onclick=()=>{if(this.allowed()&&!this.off.size&&this.fps!=null){this.base=this.fps;this.display()}};
  $('perfRestore').onclick=()=>this.reset();
  this.clear();
 }
 allowed(){
  const m=this.menu;
  return m.active&&!m.root.hidden&&m.page==='performance'&&(!m.authorization?.expires||Date.now()<m.authorization.expires);
 }
 toggle(key,paused){
  if(paused)this.off.add(key);else this.off.delete(key);
  const button=this.controls.get(key);
  button.setAttribute('aria-checked',String(!paused));
  button.parentElement.classList.toggle('perfPaused',paused);
  this.apply(key,paused);
  this.clear();
 }
 reset(leave=false){
  if(leave)this.base=null;
  for(const key of [...this.off])this.toggle(key,false);
  this.clear();
 }
 clear(){
  this.time=0;this.frames=0;this.fps=null;this.warmup=.4;
  this.display();
 }
 display(){
  const f=this.fps,delta=f==null||this.base==null?null:f-this.base;
  this.readings[0].textContent=f==null?'—':f.toFixed(1);
  this.readings[1].textContent=f==null?'—':(1000/f).toFixed(1)+' ms';
  this.readings[2].textContent=delta==null?'—':(delta>0?'+':'')+delta.toFixed(1);
  $('perfBase').disabled=!!this.off.size||f==null;
  $('perfStatus').textContent=(this.base==null?'No baseline':'Baseline '+this.base.toFixed(1)+' FPS')+' · '+this.off.size+' off'+(f==null?' · Measuring…':'');
 }
 sample(seconds){
  if(!this.allowed()){if(this.off.size)this.reset(true);return}
  if(seconds<=0||seconds>2){this.clear();return}
  if(this.warmup>0){this.warmup-=seconds;return}
  this.frames++;this.time+=seconds;
  if(this.time<1)return;
  this.fps=this.frames/this.time;this.frames=this.time=0;this.display();
 }
}

