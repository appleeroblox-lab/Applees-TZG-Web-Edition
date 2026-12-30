import {explorationEligible} from './exploration-destinations.js?v=331';
import {closeMenuDialog,showMenu,menuMotion} from './menu-motion.js?v=187';
import {AccountBirthday} from './account-birthday.js?v=187';
import {accountEndpoint,realEmail,shakeField,verifyEmailChangeCode} from './account-auth-flow.js?v=187';
import {uiIcon,iconButton} from './ui-icons.js?v=91';
const $=id=>document.getElementById(id),make=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node};
export class AccountPages{
 constructor(account){this.account=account;this.page='profile';$('accountPasswordTools').hidden=true;$('accountUsernameTools').hidden=true;this.knownWorlds=new Set();this.rejectedWorlds=new Set();for(const b of $('accountPageTabs').querySelectorAll('button')){iconButton(b,b.dataset.icon);b.onclick=()=>{this.show(b.dataset.accountPage);this.load()}}iconButton($('playerAccountTitle'),'profile');iconButton($('debugMenuBtn'),'settings');for(const[id,label]of [['accountDisplayName','Edit display name'],['accountBio','Edit bio']]){const input=$(id),button=make('button');button.type='button';button.className='accountFieldEdit';button.setAttribute('aria-label',label);button.append(uiIcon('edit'));button.onclick=()=>input.focus();input.parentElement.classList.add('accountEditableField');input.after(button)}iconButton($('accountDisplaySave'),'upload');this.show('profile');document.getElementById('accountBtn').addEventListener('click',()=>queueMicrotask(()=>{if($('accountDialog').open&&account.ready){this.refreshLocal();if(this.page==='account')this.updateInactivity();this.load()}}));
 for(const[id,name]of [['accountAvatarEdit','edit'],['accountEditUsername','edit'],['accountEditDisplay','edit'],['accountPasswordOpen','settings'],['accountVerificationOpen','upload'],['accountSessionsOpen','account'],['accountBlockedOpen','friends'],['accountInventoryOpen','upload'],['accountCurrenciesOpen','upload'],['accountProgressOpen','globe'],['accountDeactivate','account'],['accountDelete','delete'],['accountSaveData','upload']])iconButton($(id),name);
 $('accountEditUsername').onclick=()=>{this.show('account');this.submenu('Change Username',$('accountUsernameTools'));$('accountUsernameTools').open=true;$('accountUsernameEdit').focus()};$('accountEditDisplay').onclick=()=>{this.show('profile');$('accountDisplayName').focus()};$('accountPasswordOpen').onclick=()=>{const tools=$('accountPasswordTools');this.submenu('Change Password',tools);tools.open=true};$('accountVerificationOpen').onclick=()=>this.security('verification');$('accountSessionsOpen').onclick=()=>this.security('sessions');$('accountBlockedOpen').onclick=()=>{closeMenuDialog($('accountDialog'));account.friends.page='blocked';account.friends.room=null;account.friends.profile=null;showMenu(account.friends.root);account.friends.refresh()};for(const kind of ['Inventory','Currencies','Progress'])$('account'+kind+'Open').onclick=()=>this.data(kind.toLowerCase());$('accountDeactivate').onclick=()=>this.manage('deactivate');$('accountDelete').onclick=()=>this.manage('delete');this.birthday=new AccountBirthday(this);
 const inactivity=$('accountInactivity14Days');
 if(inactivity)inactivity.onclick=()=>this.updateInactivity(inactivity.getAttribute('aria-checked')!=='true');
 }
 show(page){this.page=page;if(page==='account')this.updateInactivity();for(const node of document.querySelectorAll('.accountPage'))node.hidden=node.id!=='accountPage-'+page;for(const button of $('accountPageTabs').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.accountPage===page));}
 refreshLocal(){const a=this.account;if(this.owner!==a.user?.id){const inactivity=$('accountInactivity14Days');if(inactivity&&this.inactivityOwner!==a.user?.id){inactivity.disabled=true;inactivity.setAttribute('aria-checked','true');$('accountInactivityStatus').textContent='';}this.dashboard=null;globalThis.tzgPlayerProgress=null;this.knownWorlds.clear();this.owner=a.user?.id}const s=a.snapshot?.()||{fp:0,rc:0,inventory:[]};$('accountInfoUsername').textContent=a.profile?.username||'';const date=this.dashboard?.joined_at||a.user?.created_at;const joined=date?new Date(date).toLocaleDateString(): '—';$('accountJoinedDate').textContent=$('accountInfoJoined').textContent=joined;$('accountEmailVerified').textContent=!realEmail(a.user)?'Email is not added':(this.dashboard?.email_confirmed??!!a.user?.email_confirmed_at)?'Verified':'Unverified';$('accountInventoryCount').textContent=(s.inventory||[]).reduce((sum,row)=>sum+(Number(row.qty)||0),0).toLocaleString()+' items';$('accountCurrencySummary').textContent=s.fp.toLocaleString()+' FP · '+s.rc.toLocaleString()+' RC';$('accountSessionCount').textContent=this.dashboard?this.dashboard.sessions.length+' sessions':'—';$('accountBlockCount').textContent=this.dashboard?String(this.dashboard.blocked_count):'—';const progress=this.dashboard?.progress;$('accountProgressSummary').textContent=progress?'Level '+progress.level+' · '+progress.xp.toLocaleString()+' XP':'—';let role=$('accountDeveloperBadge');if(!role){role=make('span','Developer');role.id='accountDeveloperBadge';$('accountUsernameText').after(role)}role.hidden=!this.dashboard?.developer;this.birthday?.refresh();}
 async load(){if(this.loading||!this.account.ready)return;this.refreshLocal();this.loading=true;const uid=this.account.user?.id;try{const result=await this.account.rpc('tzg_account_dashboard');if(this.account.user?.id!==uid||!this.account.ready)return;this.dashboard=result;globalThis.tzgPlayerProgress=result.progress;for(const body of result.progress?.worlds||[])this.knownWorlds.add(body);$('accountDashboardStatus').textContent='';this.refreshLocal();this.recordProgress(this.account.progressSnapshot?.()||[])}catch(e){$('accountDashboardStatus').textContent=e.code==='PGRST202'?'Run account SQL 012 to enable the new account features.':e.message}finally{this.loading=false}}
 async updateInactivity(enabled){
  const toggle=$('accountInactivity14Days'),status=$('accountInactivityStatus'),uid=this.account.user?.id;
  if(!toggle||!uid||!this.account.ready||this.inactivityRequest?.uid===uid)return;
  const request=this.inactivityRequest={uid};
  const previous=this.inactivityOwner===uid?this.inactivityEnabled:undefined;
  toggle.setAttribute('aria-checked',String(enabled??previous??true));
  toggle.disabled=true;
  status.textContent=enabled===undefined?'Loading inactivity setting…':'Saving inactivity setting…';
  try{
   const args=enabled===undefined?{}:{p_delete_after_14_days:enabled};
   const saved=await this.account.rpc('tzg_account_inactivity',args);
   if(this.inactivityRequest!==request||this.account.user?.id!==uid)return;
   this.inactivityOwner=uid;
   this.inactivityEnabled=saved;
   toggle.setAttribute('aria-checked',String(saved));
   status.textContent=enabled===undefined?'':'Inactivity setting saved.';
  }catch(error){
   if(this.inactivityRequest!==request||this.account.user?.id!==uid)return;
   toggle.setAttribute('aria-checked',String(previous??true));
   status.textContent=error.message;
  }finally{
   if(this.inactivityRequest===request){
    this.inactivityRequest=null;
    toggle.disabled=this.account.user?.id!==uid||this.inactivityOwner!==uid;
   }
  }
 }
 async recordProgress(worlds){if(this.reporting||!this.account.ready||!this.dashboard)return;this.reporting=true;try{for(const body of worlds){if(!explorationEligible(body)||this.knownWorlds.has(body)||this.rejectedWorlds.has(body))continue;let progress;try{progress=await this.account.rpc('tzg_account_explore',{p_body:body})}catch(error){if(error.code==='22023'||/unknown exploration destination/i.test(error.message||'')){this.rejectedWorlds.add(body);continue}throw error}this.knownWorlds.add(body);this.dashboard.progress=progress;globalThis.tzgPlayerProgress=progress}this.refreshLocal()}catch(e){this.progressError=e;$('accountDashboardStatus').textContent=''}finally{this.reporting=false}}
 submenu(title,content){this.closeSubmenu?.();const dialog=make('dialog');dialog.className='accountSubmenu';dialog.setAttribute('aria-label',title);const head=make('div');head.className='dialogHead';head.append(make('h2',title));const close=make('button','✕');close.type='button';close.setAttribute('aria-label','Close '+title);head.append(close);this.submenuHomes??=new WeakMap();if(!this.submenuHomes.has(content))this.submenuHomes.set(content,{parent:content.parentNode,next:content.nextSibling});const {parent,next}=this.submenuHomes.get(content);content.hidden=false;dialog.append(head,content);document.body.append(dialog);let closed=false;const finish=()=>{if(closed)return;closed=true;menuMotion(dialog,false,()=>{if(content.parentNode===dialog){content.hidden=true;if(next&&next.parentNode===parent)parent.insertBefore(content,next);else parent.append(content)}dialog.close?.();dialog.remove();if(this.closeSubmenu===finish)this.closeSubmenu=null})};close.onclick=finish;dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});for(const type of ['keydown','keyup','pointerdown'])dialog.addEventListener(type,e=>e.stopPropagation());this.closeSubmenu=finish;if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');showMenu(dialog);return dialog;}
 async security(kind){const detail=$('accountSecurityDetail');this.submenu(kind==='sessions'?'Active Sessions':'Email Verification',detail);detail.replaceChildren();await this.load();if(kind==='verification'){
 const {data,error}=await this.account.client.auth.getUser();
 if(error){detail.append(make('p',error.message));return;}
 this.account.user=data.user;
 this.emailSettings(detail);
 }else{detail.append(make('h4','Active Sessions'));for(const session of this.dashboard?.sessions||[]){const row=make('article');row.className='accountSessionRow';row.append(make('strong',session.current?'This device':session.device||'Browser session'),make('small',session.game_active?'Current game session':'Signed in'));if(session.created_at)row.append(make('time',new Date(session.created_at).toLocaleString()));detail.append(row)}const button=make('button','Sign out other sessions');button.type='button';button.onclick=()=>this.manage('revoke_others');detail.append(button)}}
 emailSettings(detail){
  const account=this.account,user=account.user,email=realEmail(user);
  const form=make('form'),input=make('input'),password=make('input');
  const send=make('button','Send verification code'),cancel=make('button','Cancel'),remove=make('button','Remove email'),status=make('p');
  const actions=make('div'),tools=make('div'),codes=make('div');
  let pending=user.new_email||'',busy=false;
  detail.append(make('p',email?'Current email: '+email:'Email is not added'));
  form.className='accountEmailVerification';
  input.type='email';input.placeholder='New email address';input.autocomplete='email';input.maxLength=254;input.value=pending||email;input.setAttribute('aria-label','New email address');
  password.type='password';password.placeholder='Current password';password.autocomplete='current-password';password.setAttribute('aria-label','Current password');password.hidden=!email;
  send.type='submit';cancel.type=remove.type='button';remove.hidden=!email;status.setAttribute('role','status');
  actions.className='accountEmailActions';tools.className='accountEmailTools';codes.className='accountEmailCodes';
  actions.append(send,cancel);tools.append(remove);form.append(input,password,actions,codes,tools,status);detail.append(form);

  const refreshUser=async()=>{
   const {data,error}=await account.client.auth.getUser();
   if(error)throw error;
   account.user=data.user;account.renderProfile();
  };
  const run=async task=>{
   if(busy)return;
   busy=true;
   for(const button of form.querySelectorAll('button'))button.disabled=true;
   try{await task();}
   catch(error){status.textContent=error.message;}
   finally{busy=false;for(const button of form.querySelectorAll('button'))button.disabled=false;}
  };
  const renderCodes=()=>{
   codes.replaceChildren();
   codes.hidden=!pending;
   send.textContent=pending?'Resend codes':'Send verification code';
   if(!pending)return;
   codes.append(make('p','Codes expire after 10 minutes. Enter the code for each inbox shown below.'));
   const inboxes=email?[['current',email],['new',pending]]:[['new',pending]];
   for(const [inbox,address] of inboxes){
    const row=make('div'),label=make('label'),code=make('input'),verify=make('button','Verify');
    row.className='accountEmailCode';label.textContent=(inbox==='current'?'Current email code':'New email code')+' · '+address;
    code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;code.placeholder='Six-digit code';
    label.append(code);verify.type='button';row.append(label,verify);codes.append(row);
    verify.onclick=()=>run(async()=>{
     if(!/^\d{6}$/.test(code.value.trim())){shakeField(code);throw Error('Enter the six-digit code from this inbox.');}
     if(await verifyEmailChangeCode(account.client,inbox,code.value.trim())){
      await account.rpc('tzg_player_session_start');
      await refreshUser();detail.replaceChildren();this.emailSettings(detail);
      const result=detail.querySelector('[role=status]');result.textContent='Email verified and updated.';
     }else{
      row.hidden=true;
      status.textContent='Code verified. Enter the code from the other inbox to finish.';
     }
    });
    code.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();verify.click();}};
   }
  };
  const request=action=>run(async()=>{
   const target=input.value.trim();
   if(action==='email_start'&& !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)){shakeField(input);throw Error('Enter a valid email address.');}
   if(email&&!password.value){shakeField(password);throw Error('Enter your current password.');}
   const result=await accountEndpoint(account.client,action,{email:target,password:password.value,redirect_to:account.redirectURL()});
   password.value='';
   if(action==='email_remove'){
    if(result.session){const {error}=await account.client.auth.setSession(result.session);if(error)throw error;await account.rpc('tzg_player_session_start');}
    await refreshUser();detail.replaceChildren();this.emailSettings(detail);return;
   }
   pending=target.toLowerCase();
   await refreshUser();
   renderCodes();
   status.textContent=email?'Check your current and new inboxes for their codes.':'Check your new inbox for the verification code.';
  });
  form.onsubmit=event=>{event.preventDefault();request('email_start');};
  cancel.onclick=()=>{if(!busy){password.value='';this.closeSubmenu?.();}};
  remove.onclick=()=>{
   if(!password.value){shakeField(password);status.textContent='Enter your current password.';return;}
   const confirm=make('button','Confirm remove email');confirm.type='button';confirm.onclick=()=>request('email_remove');
   status.replaceChildren(make('span','Remove your recovery email? Password recovery will be unavailable. '),confirm);
  };
  renderCodes();
 }
 data(kind){this.refreshLocal();const detail=$('accountDataDetail');detail.hidden=false;detail.replaceChildren();const s=this.account.snapshot();if(kind==='inventory'){detail.append(make('h4','Inventory'));for(const item of s.inventory||[]){const row=make('p',item.type+' · '+item.body+' × '+item.qty);row.setAttribute('translate','no');detail.append(row)}if(!s.inventory?.length)detail.append(make('p','Inventory is empty.'))}else if(kind==='currencies'){detail.append(make('h4','Currencies'),make('p',s.fp.toLocaleString()+' FP'),make('p',s.rc.toLocaleString()+' RC'))}else{const p=this.dashboard?.progress;detail.append(make('h4','Game Progress'));if(p){detail.append(make('p','Level '+p.level),make('p',p.level_xp+' / '+(p.required_xp??'MAX')+' XP'));const bar=make('progress');bar.value=p.level_xp;bar.max=p.required_xp||1;detail.append(bar,make('p',p.worlds.length+' worlds explored'));for(const name of p.worlds){const line=make('p',name);line.setAttribute('translate','no');detail.append(line)}}else detail.append(make('p','Run account SQL 012 to enable exploration progress.'))}}
 manage(action){if(this.actionOpen)return;this.actionOpen=true;const dialog=make('dialog');dialog.className='accountActionModal';const title=action==='delete'?'Delete Account':action==='deactivate'?'Deactivate Account':'Sign out other sessions';dialog.setAttribute('aria-label',title);const h=make('h2',title),description=make('p',action==='delete'?'Permanently remove your login, profile, inventory and currencies. Previous moderation reports may remain.':action==='deactivate'?'Hide your profile and stop game access until you sign in and reactivate. Your data stays saved.':'Keep this device signed in and end your other account sessions.');const form=make('form'),password=make('input');password.type='password';password.required=true;password.autocomplete='current-password';password.placeholder='Current password';password.setAttribute('aria-label','Current password');const confirmation=make('input');confirmation.placeholder='Type DELETE';confirmation.setAttribute('aria-label','Type DELETE');confirmation.required=action==='delete';const status=make('p');status.setAttribute('role','status');const buttons=make('div');buttons.className='accountActionButtons';const cancel=make('button','Cancel'),confirm=make('button',title);cancel.type='button';confirm.type='submit';buttons.append(cancel,confirm);form.append(password);if(action==='delete')form.append(confirmation);form.append(status,buttons);const head=make('div'),dismiss=make('button','✕');
 head.className='dialogHead';dismiss.type='button';dismiss.setAttribute('aria-label','Close');
 head.append(h,dismiss);dialog.append(head,description,form);document.body.append(dialog);let busy=false;const close=()=>{if(busy)return;password.value='';closeMenuDialog(dialog,()=>{dialog.remove();this.actionOpen=false})};dismiss.onclick=cancel.onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close()});for(const type of ['pointerdown','keydown','keyup'])dialog.addEventListener(type,e=>e.stopPropagation());form.onsubmit=async e=>{e.preventDefault();if(busy)return;if(action==='delete'&&confirmation.value!=='DELETE'){status.textContent='Type DELETE to continue.';return}busy=true;dismiss.disabled=confirm.disabled=cancel.disabled=true;const secret=password.value;password.value='';let authenticated=false;try{if(this.account.cloud?.ready)await this.account.cloud.flush();const{error}=await this.account.client.auth.signInWithPassword({email:this.account.user.email,password:secret});if(error)throw error;authenticated=true;await this.account.rpc('tzg_player_session_start');const result=await this.account.rpc('tzg_account_manage',{p_action:action,p_confirmation:action==='delete'?'DELETE':''});if(!result)throw Error('The server did not confirm this action.');if(action==='revoke_others'){busy=false;close();await this.load();if(this.closeSubmenu)await this.security('sessions');return}this.account.cloud?.dispose();this.account.chat.stop();this.account.loadedId=null;this.account.ready=false;await this.account.client.auth.signOut({scope:'local'}).catch(()=>{});this.account.ready=false;this.account.loadedId=null;this.account.user=null;this.account.profile=null;busy=false;close();this.account.setMode('login');this.account.show();$('accountStatus').textContent=action==='deactivate'?'Account deactivated. Sign in again to reactivate.':'Account deleted.'}catch(error){if(authenticated)await this.account.rpc('tzg_player_session_start').catch(()=>{});status.textContent=error.code==='PGRST202'?'Run account SQL 012 before using this action.':error.message;busy=false;dismiss.disabled=confirm.disabled=cancel.disabled=false}};if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');showMenu(dialog);password.focus();}
}

