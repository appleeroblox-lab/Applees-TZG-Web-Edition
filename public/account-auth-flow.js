import {installEntryPresentation} from './entry-presentation.js?v=207';
import {installEntryMenu} from './entry-menu.js?v=203';
import {openChoiceMenu} from './selection-menu.js?v=187';
// Shared by the preloader and in-game sign-in: one state machine, one account form.
export const INTERNAL_EMAIL=/@accounts\.tzg\.invalid$/i;
export const realEmail=user=>user?.email&&!INTERNAL_EMAIL.test(user.email)?user.email:'';
export const verifiedEmail=user=>realEmail(user)&&user?.email_confirmed_at?realEmail(user):'';
export function authMessage(error){
 const text=String(error?.message||error||'Account request failed. Please retry.'),code=String(error?.code||'');
 if(/email.*(?:already|exists)|already.*(?:registered|email)|user_already_exists|email_exists/i.test(text+' '+code))return 'This email is already registered. Sign in or use Forgot password.';
 if(/username.*(?:taken|exists|unavailable)/i.test(text))return 'Username already taken. Choose a different username.';
 if(/invalid.*(?:credentials|password)|incorrect.*(?:email|password)|wrong.*password|invalid_credentials/i.test(text+' '+code))return 'Account not found or wrong password. Check your email or username and try again.';
 if(/rate.limit|too many|over_.*rate_limit/i.test(text+' '+code))return 'Too many attempts. Please wait a while, then try again.';
 if(/error sending|email delivery unavailable|unexpected_failure/i.test(text+' '+code))return 'Could not send the email right now. Please try again later.';
 if(/failed to fetch|failed to send.*(?:request|function)|network.*(?:error|failed)/i.test(text))return 'Could not reach the account service. '+text;
 return text;
}
export function ageOn(date,today=new Date()){const d=new Date(date+'T00:00:00Z');let age=today.getUTCFullYear()-d.getUTCFullYear();if(today.getUTCMonth()<d.getUTCMonth()||today.getUTCMonth()===d.getUTCMonth()&&today.getUTCDate()<d.getUTCDate())age--;return age}
export function shakeField(input){if(!input)return;clearTimeout(input._errorTimer);input.classList.remove('accountFieldError');void input.offsetWidth;input.classList.add('accountFieldError');input.setAttribute('aria-invalid','true');input.focus?.();input._errorTimer=setTimeout(()=>{input.classList.remove('accountFieldError');input.removeAttribute('aria-invalid')},950)}
export async function accountEndpoint(client,action,body={}){const {data,error}=await client.functions.invoke('account-auth',{body:{action,...body}});if(error){let message=error.context?.message||error.message;try{message=(await error.context.json()).error||message}catch{}throw Error(message||'Account request failed. Please retry.')}if(data?.error)throw Error(data.error);return data}
export async function verifyEmailChangeCode(client,inbox,code){
 const result=await accountEndpoint(client,'email_verify',{inbox,code});
 if(result.session){
  const {error}=await client.auth.setSession(result.session);
  if(error)throw error;
 }
 return result.verified;
}
export class AccountAuthFlow{
 constructor({root,client,onSuccess,redirect=()=>location.origin+location.pathname}){Object.assign(this,{root,getClient:client,onSuccess,redirect});this.doc=root.ownerDocument;this.mode='login';this.step='profile';this.avatar=null;this.created=false;this.pendingEmail='';this.emailSendFailed=false;this.busy=false;this.$=id=>root.querySelector('#'+id);this.$('accountForm').onsubmit=e=>{e.preventDefault();this.submit()};this.$('accountLoginTab').onclick=()=>this.setMode('login');this.$('accountSignupTab').onclick=()=>this.setMode('signup');this.$('accountForgot').onclick=()=>this.forgot();this.installRecoveryCode();this.$('signupBack').onclick=()=>this.back();this.$('signupSkipEmail').onclick=()=>this.create(true);this.$('signupEmailContinue').onclick=()=>this.finish();this.$('signupCheckEmail').onclick=()=>this.checkEmail();
 const signupCode=this.doc.createElement('input');
 signupCode.id='signupEmailCode';signupCode.type='text';signupCode.inputMode='numeric';signupCode.autocomplete='one-time-code';signupCode.maxLength=6;signupCode.placeholder='Six-digit code';signupCode.setAttribute('aria-label','Email verification code');
 this.$('signupEmailCode')?.remove();this.$('signupCheckEmail').before(signupCode);this.$('signupCheckEmail').textContent='Verify code';
this.$('signupAvatarChoose').onclick=()=>this.openAvatarPicker();this.$('accountUsername').onblur=()=>this.checkUsername().catch(error=>this.status(authMessage(error),'error'));this.$('accountUsername').oninput=()=>{clearTimeout(this.checkTimer);this.checkTimer=setTimeout(()=>this.checkUsername().catch(error=>this.status(authMessage(error),'error')),400)};this.$('signupMonth').onchange=this.$('signupYear').onchange=()=>this.updateDays();this.installBirthdayChoices();this.fillBirthdays();this.setMode('login');this.refreshRules=installEntryMenu(root,this);this.presentation=installEntryPresentation(root);this.$('accountPassword').addEventListener('input',()=>{this.$('accountForgot').hidden=this.mode!=='login'})}
 status(text,kind='info'){
  const node=this.$('accountStatus');node.textContent=text;node.dataset.kind=kind;node.setAttribute('role',kind==='error'?'alert':'status');
  if(text&&this.root.dataset.entry==='form')node.scrollIntoView?.({block:'nearest'});
 }
 setMode(mode){if(this.busy)return;this.$('accountConnected').hidden=true;this.$('accountForm').hidden=false;if(mode!=='signup')this.oauthUser=null;this.authUser=null;this.mode=mode;this.step='profile';this.created=false;this.pendingEmail='';this.emailSendFailed=false;this.recoverySession=null;clearInterval(this.resendTimer);this.$('accountUsernameCheck').textContent='';this.$('accountPassword').value=this.$('accountConfirm').value='';this.$('accountForgot').hidden=true;this.$('signupCreating').hidden=true;this.root.dataset.mode=mode;this.render();this.status('')}
 render(){const signup=this.mode==='signup',recovery=this.mode==='recovery',code=this.mode==='recovery-code';this.$('recoveryCodePanel').hidden=!code;this.root.dataset.signupStep=this.step;this.root.dataset.oauth=String(!!this.oauthUser);this.$('signupProfile').hidden=!(signup&&this.step==='profile');this.$('signupBirthday').hidden=!(signup&&this.step==='birthday');this.$('signupEmail').hidden=!(signup&&this.step==='email')||!!this.oauthUser||!!verifiedEmail(this.authUser);const email=verifiedEmail(this.oauthUser||this.authUser);this.$('signupVerifiedEmailRow').hidden=!signup||this.step!=='profile'||!email;this.$('signupVerifiedEmail').value=email;this.$('signupPasswordFields').hidden=code||!!this.oauthUser||signup&&this.step!=='birthday';this.$('accountEmailRow').hidden=signup||recovery||code;this.$('accountConfirmRow').hidden=!(recovery||signup&&this.step==='birthday');this.$('accountTabs').hidden=true;this.$('signupBack').hidden=!signup||this.step==='profile'||this.created;this.$('signupSkipEmail').hidden=!(signup&&this.step==='email')||this.created;this.$('signupEmailContinue').hidden=!this.created;this.$('signupCheckEmail').hidden=!this.created||!this.pendingEmail;this.$('signupEmailCode').hidden=this.$('signupCheckEmail').hidden;this.$('accountSubmit').hidden=code||this.created&&!this.emailSendFailed;this.$('accountSubmit').textContent=signup?(this.step==='email'?'Verify':this.step==='birthday'?'Confirm':'Continue'):recovery?'Set new password':'Log in';this.$('accountForgot').hidden=this.mode!=='login';this.$('accountGuest').hidden=true;this.$('accountPassword').autocomplete=signup||recovery?'new-password':'current-password';this.$('accountLoginTab').setAttribute('aria-pressed',String(!signup));this.$('accountSignupTab').setAttribute('aria-pressed',String(signup));this.$('accountTitle').textContent=signup?this.step==='birthday'?'When is your birthday?':this.step==='email'?'Add your email':'Create your profile':code?'Enter Verification Code':recovery?'Reset your password':'Sign in';for(const input of this.$('accountForm').querySelectorAll('input,select'))input.required=false;this.$('accountEmail').required=!signup&&!recovery;this.$('accountPassword').required=!signup||this.step==='birthday';const page=this.mode+':'+this.step;if(this.renderedPage!==page){this.renderedPage=page;const card=this.root.querySelector('.accountCard');if(card)card.scrollTop=0;this.root.scrollTop=0;}}
 fillBirthdays(){const month=this.$('signupMonth'),year=this.$('signupYear');month.innerHTML='<option value="">Month</option>';year.innerHTML='<option value="">Year</option>';for(let m=1;m<=12;m++){const o=this.doc.createElement('option');o.value=String(m);o.textContent=new Date(Date.UTC(2000,m-1)).toLocaleString('en',{month:'long',timeZone:'UTC'});month.append(o)}for(let y=new Date().getUTCFullYear();y>=1900;y--){const o=this.doc.createElement('option');o.value=String(y);o.textContent=String(y);year.append(o)}this.updateDays()}
 updateDays(){const d=this.$('signupDay'),old=d.value,m=Number(this.$('signupMonth').value),y=Number(this.$('signupYear').value);d.innerHTML='<option value="">Day</option>';const count=m?new Date(Date.UTC(y||2000,m,0)).getUTCDate():31;for(let i=1;i<=count;i++){const o=this.doc.createElement('option');o.value=String(i);o.textContent=String(i);d.append(o)}if(old&&Number(old)<=count){try{d.value=old}catch{[...d.options].find(o=>o.value===old)?.setAttribute('selected','')}}this.syncBirthdayChoices();}
 birthday(){const y=this.$('signupYear').value,m=this.$('signupMonth').value,d=this.$('signupDay').value;if(!y||!m||!d)throw this.invalid('Choose your month, day and year.','signupMonth');const date=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'),age=ageOn(date);if(date>new Date().toISOString().slice(0,10)||age<0||age>125)throw this.invalid('Choose a valid birthday.','signupYear');return {date,age}}
 invalid(message,id){shakeField(this.$(id+'Choice')||this.$(id));const error=Error(message);error.field=id;return error}
 async checkUsername(){const input=this.$('accountUsername'),name=input.value.trim().toLowerCase(),status=this.$('accountUsernameCheck');const seq=this.nameRequest=(this.nameRequest||0)+1;if(!/^[a-z0-9_]{3,36}$/.test(name)||name.startsWith('p_')){status.textContent='Use 3–36 letters, numbers or underscores.';status.dataset.state='error';return false}status.textContent='Checking availability…';const client=this.getClient();if(!client){status.textContent='Account connection is still starting. Please retry.';status.dataset.state='error';return false}const {data,error}=await client.rpc('tzg_username_available',{p_username:name});if(seq!==this.nameRequest)return false;status.textContent=error?'Could not check username. Try again.':data?'Username available.':'Username already taken.';status.dataset.state=error||!data?'error':'success';if(error)throw error;return !!data}
 installBirthdayChoices(){for(const name of ['Month','Day','Year']){const select=this.$('signup'+name);this.root.querySelectorAll('#'+select.id+'Choice').forEach(node=>node.remove());const button=this.doc.createElement('button');select.hidden=true;button.type='button';button.id=select.id+'Choice';button.className='gameSelectTrigger';button.onclick=()=>{const menu=openChoiceMenu(this.doc,{owner:button,title:'Choose '+name.toLowerCase(),selected:select.value,choices:[...select.options].filter(o=>o.value).map(o=>({value:o.value,label:o.textContent})),onChoose:value=>{try{select.value=value}catch{for(const option of select.options)option.removeAttribute('selected');[...select.options].find(o=>o.value===value)?.setAttribute('selected','')}select.dispatchEvent(new (this.doc.defaultView?.Event||Event)('change',{bubbles:true}));this.syncBirthdayChoices()}});menu.root.classList.add('signupSelection')};select.after(button);select.onchange=()=>{if(name!=='Day')this.updateDays();else this.syncBirthdayChoices()}}}
 syncBirthdayChoices(){for(const name of ['Month','Day','Year']){const select=this.$('signup'+name),button=this.$(select.id+'Choice');if(!button)continue;const chosen=[...select.options].find(o=>o.value===select.value);button.textContent=chosen?.textContent||name;button.setAttribute('aria-label',name+': '+button.textContent)}}
 async openAvatarPicker(){try{if(!this.photoLibrary){const [{PhotoLibrary},{AvatarCropEditor}]=await Promise.all([import('./photo-library.js?v=187'),import('./avatar-crop.js?v=187')]);if(this.photoLibrary)return;this.crop=new AvatarCropEditor({namespace:'signup',onSave:image=>{this.avatar=image;this.$('signupAvatarPreview').src=image;this.status('Profile image ready.')}});this.photoLibrary=new PhotoLibrary(this.$('signupAvatar'),{id:'signupPhotoLibrary',onChoose:file=>this.crop.open(file),onReturn:()=>this.crop.ensureVisible(),onStatus:text=>this.status(text)});}this.photoLibrary.open()}catch(e){this.status(e.message||'Could not open image chooser.')}}
 releaseAvatarPicker(){if(!this.photoLibrary)return;const input=this.$('signupAvatar')||this.photoLibrary.input;this.crop.close();this.crop.root.remove();this.photoLibrary.dispose();input.hidden=true;this.root.querySelector('.signupAvatarLabel')?.append(input);this.photoLibrary=this.crop=null;}
 async submit(){if(this.mode==='recovery-code'){await this.verifyRecoveryCode();return;}if(this.busy||(this.mode!=='recovery'&&!this.root.rulesAllowed?.()))return;const client=this.getClient();if(!client){this.status('Account connection is still starting.');return}this.busy=true;this.$('accountSubmit').disabled=true;try{const password=this.$('accountPassword').value;if(this.mode==='signup'){
 if(this.step==='profile'){const name=this.$('accountName').value.trim();if(!name||name.length>32)throw this.invalid('Use a display name with 1–32 characters.','accountName');if(!await this.checkUsername())throw this.invalid(this.$('accountUsernameCheck').textContent||'Choose an available username.','accountUsername');this.step='birthday';this.status('');this.render();return}
 if(this.step==='birthday'){const {date,age}=this.birthday();if(this.oauthUser){this.showBirthdayConfirmation(date,age);return}if(password.length<12||password.length>128)throw this.invalid('Use a password with 12–128 characters.','accountPassword');if(password!==this.$('accountConfirm').value)throw this.invalid('Passwords do not match.','accountConfirm');this.showBirthdayConfirmation(date,age);return}
 this.busy=false;await this.create(false);return;
 }
 if(!password||password.length>128)throw this.invalid('Enter your password.','accountPassword');
 if(this.mode==='recovery'){if(password.length<12)throw this.invalid('Use a password with 12–128 characters.','accountPassword');if(password!==this.$('accountConfirm').value)throw this.invalid('Passwords do not match.','accountConfirm');if(this.recoverySession){const result=await client.auth.setSession(this.recoverySession);if(result.error)throw result.error;this.recoverySession=null;}const {error}=await client.auth.updateUser({password});if(error)throw error;this.$('accountPassword').value=this.$('accountConfirm').value='';await this.onSuccess();return}
 const identifier=this.$('accountEmail').value.trim();if(!identifier)throw this.invalid('Enter your email or username.','accountEmail');this.status('Signing in…');let result;if(identifier.includes('@'))result=await client.auth.signInWithPassword({email:identifier,password});else{const data=await accountEndpoint(client,'login',{identifier,password});result=await client.auth.setSession(data.session)}if(result.error)throw result.error;this.$('accountPassword').value=this.$('accountConfirm').value='';this.releaseAvatarPicker();await this.onSuccess();
 }catch(e){let message=e.message||'Account request failed.';if(this.mode==='login'&&!e.field){if(/account.*not found|user.*not found|unknown.*(?:account|user)/i.test(message)){this.$('accountForgot').hidden=false;shakeField(this.$('accountEmail'));message='Account not found. Check your email or username.';}else if(/incorrect|invalid.*(?:credentials|password)|wrong.*password|invalid_credentials/i.test(message+' '+(e.code||''))){this.$('accountForgot').hidden=false;shakeField(this.$('accountEmail'));shakeField(this.$('accountPassword'));message='Account not found or wrong password. Check your email, username and password.';}}this.status(authMessage({...e,message}),'error');}finally{this.busy=false;this.$('accountSubmit').disabled=this.mode!=='recovery'&&!this.root.querySelector('#accountRulesAccepted').checked}}
 showBirthdayConfirmation(date,age){this.root.querySelector('#birthdayConfirmation')?.remove();const modal=this.doc.createElement('dialog');modal.id='birthdayConfirmation';modal.className='birthdayConfirmation';modal.setAttribute('aria-label','Birthday Confirmation');modal.innerHTML='<div class="dialogHead"><h2>Birthday Confirmation</h2><button type="button" class="birthdayClose" aria-label="Close birthday confirmation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 18 18M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div><p></p><button type="button" class="primary birthdayContinue">Continue</button>';modal.querySelector('p').textContent='Are you sure that you are '+age+' Years Old?';const close=()=>{modal.close?.();modal.remove();this.$('accountSubmit').focus?.()};modal.querySelector('.birthdayClose').onclick=close;modal.querySelector('.birthdayContinue').onclick=()=>{this.birthDate=date;close();if(this.oauthUser){this.completeGoogle();return}if(verifiedEmail(this.authUser)){this.finish();return}this.step='email';this.render();this.status('Add a recovery email, or choose Maybe later. Without an email, password recovery is unavailable.')};modal.addEventListener('cancel',e=>{e.preventDefault();close()});for(const type of ['keydown','keyup','pointerdown'])modal.addEventListener(type,e=>e.stopPropagation());this.root.append(modal);if(modal.showModal)modal.showModal();else modal.setAttribute('open','');modal.querySelector('.birthdayContinue').focus?.()}
 back(){if(this.busy)return;this.step=this.step==='email'?'birthday':'profile';this.render();this.status('')}
 async create(skip){if(this.busy||!this.root.rulesAllowed?.())return;if(this.oauthUser){await this.completeGoogle();return}if(this.created){if(skip)await this.finish();else await this.sendSignupVerification();return}const client=this.getClient(),email=this.$('signupRecoveryEmail').value.trim();if(!skip&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){this.status('Enter a valid email address, or choose Maybe later.');shakeField(this.$('signupRecoveryEmail'));return}this.busy=true;this.$('signupCreating').hidden=false;try{const data=await accountEndpoint(client,'signup',{username:this.$('accountUsername').value.trim().toLowerCase(),display_name:this.$('accountName').value.trim(),password:this.$('accountPassword').value,date_of_birth:this.birthDate,avatar:this.avatar});const session=await client.auth.setSession(data.session);if(session.error)throw session.error;this.created=true;this.authUser=session.data?.user||data.session?.user;this.$('accountPassword').value=this.$('accountConfirm').value='';if(verifiedEmail(this.authUser)){await this.finish();return}if(skip){await this.finish();return}await this.sendSignupVerification();}catch(e){this.status(authMessage(e),'error');}finally{this.busy=false;this.$('signupCreating').hidden=true;this.$('accountSubmit').disabled=!this.root.rulesAllowed?.()}}
 async sendSignupVerification(){
  const email=this.$('signupRecoveryEmail').value.trim(),submit=this.$('accountSubmit');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){this.status('Enter a valid email address.','error');shakeField(this.$('signupRecoveryEmail'));return}
  this.busy=true;submit.disabled=true;
  try{
   await accountEndpoint(this.getClient(),'email_start',{email,redirect_to:this.redirect()});
   this.pendingEmail=email;this.emailSendFailed=false;this.$('signupEmailCode').value='';
   this.status('Verification sent. Enter the six-digit code from your email within 10 minutes, or verify later from Account settings.','success');
  }catch(error){
   this.emailSendFailed=true;
   this.status(authMessage(error)+' Your account was created. Retry verification or continue and add an email later.','error');
  }finally{this.busy=false;submit.disabled=false;this.render()}
 }
 async checkEmail(){if(this.checking)return;this.checking=true;try{const client=this.getClient(),code=this.$('signupEmailCode').value.trim();if(code){if(!/^\d{6}$/.test(code))throw Error('Enter the six-digit code from your email.');await verifyEmailChangeCode(client,'new',code);}const {data,error}=await client.auth.getUser();if(error)throw error;if(verifiedEmail(data.user)?.toLowerCase()===this.pendingEmail.toLowerCase()&&this.pendingEmail){this.authUser=data.user;this.status('Email verified.','success');await this.finish()}else this.status('Verification is still pending. Enter the latest code from your email.')}catch(e){this.status(e.message)}finally{this.checking=false}}
 async finish(){if(!this.root.rulesAllowed?.())return;this.$('signupCreating').hidden=false;try{this.releaseAvatarPicker();await this.onSuccess()}finally{this.$('signupCreating').hidden=true}}
 async google(){if(this.busy||!this.root.rulesAllowed?.())return;const client=this.getClient();if(!client){this.status('Account connection is still starting. Please retry.');return}this.busy=true;this.$('accountGoogle').disabled=true;try{this.status('Opening Google sign-in…');const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:this.redirect(),queryParams:{prompt:'select_account'}}});if(error)throw error}catch(e){this.status(/provider.*(?:enabled|disabled|unsupported)/i.test(e.message)?'Google sign-in is not configured yet. Please use Email or Username for now.':e.message)}finally{this.busy=false;this.refreshRules?.()}}
 async resumeGoogle(user){if(!user?.identities?.some(i=>i.provider==='google')&&user?.app_metadata?.provider!=='google')return false;const {data,error}=await this.getClient().rpc('tzg_google_profile_status');if(error)throw error;if(data?.complete)return false;this.oauthUser=user;this.root.dataset.entry='form';this.setMode('signup');this.$('accountName').value=(user.user_metadata?.full_name||user.user_metadata?.name||'').slice(0,32);this.avatar=null;const picture=user.user_metadata?.avatar_url||user.user_metadata?.picture;if(/^https:\/\/[^/]*googleusercontent\.com\//i.test(picture||''))this.$('signupAvatarPreview').src=picture;this.status('Complete your profile to continue. Your Google email is already verified.');return true}
 async completeGoogle(){if(this.busy||!this.root.rulesAllowed?.())return;this.busy=true;this.$('signupCreating').hidden=false;try{const {error}=await this.getClient().rpc('tzg_google_profile_complete',{p_username:this.$('accountUsername').value.trim().toLowerCase(),p_display_name:this.$('accountName').value.trim(),p_date:this.birthDate,p_avatar:this.avatar});if(error)throw error;this.oauthUser=null;await this.finish()}catch(e){this.status(authMessage(e),'error')}finally{this.busy=false;this.$('signupCreating').hidden=true;this.refreshRules?.()}}
 installRecoveryCode(){
  this.$('recoveryCodePanel')?.remove();
  const panel=this.doc.createElement('section');
  panel.id='recoveryCodePanel';
  panel.hidden=true;
  panel.innerHTML=`<p>If the account has a verified email, check your inbox for a six-digit code. It expires in 10 minutes.</p>
   <label for="recoveryCode">Verification code</label>
   <div class="recoveryCodeEntry">
    <div class="recoveryCodeDigits" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
    <input id="recoveryCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}">
   </div>
   <button id="recoveryCodeVerify" class="primary" type="submit">Verify</button>
   <button id="recoveryCodeResend" type="button">Resend code</button>
   <button id="recoveryCodeBack" type="button">Back</button>`;
  this.$('accountForm').append(panel);
  this.$('recoveryCode').oninput=()=>this.renderRecoveryCode();
  this.$('recoveryCodeResend').onclick=()=>this.forgot();
  this.$('recoveryCodeBack').onclick=()=>this.setMode('login');
 }
 renderRecoveryCode(){
  const input=this.$('recoveryCode');
  input.value=input.value.replace(/[^0-9]/g,'').slice(0,6);
  this.root.querySelectorAll('.recoveryCodeDigits span').forEach((digit,index)=>{digit.textContent=input.value[index]||''});
 }
 startResendTimer(){
  clearInterval(this.resendTimer);
  this.resendAt=Date.now()+60000;
  const refresh=()=>{
   const seconds=Math.max(0,Math.ceil((this.resendAt-Date.now())/1000));
   const button=this.$('recoveryCodeResend');
   button.disabled=!!seconds||this.busy;
   button.textContent=seconds?`Resend (${seconds}s)`:'Resend code';
   if(!seconds)clearInterval(this.resendTimer);
  };
  refresh();
  this.resendTimer=setInterval(refresh,1000);
 }
 async verifyRecoveryCode(){
  if(this.busy)return;
  const input=this.$('recoveryCode'),button=this.$('recoveryCodeVerify'),client=this.getClient();
  if(!/^\d{6}$/.test(input.value)){this.status('Enter the six-digit code from your email.','error');input.focus();return}
  this.busy=true;button.disabled=true;this.status('Checking your code…');
  try{
   const {session}=await accountEndpoint(client,'recover_verify',{identifier:this.recoveryIdentifier,code:input.value});
   if(!session?.access_token||!session?.refresh_token)throw Error('Could not verify the code. Please retry.');
   this.busy=false;this.setMode('recovery');this.recoverySession=session;
   this.$('accountSubmit').disabled=false;this.$('accountPassword').focus();
   this.status('Code verified. Choose a new password.','success');
  }catch(error){this.status(authMessage(error),'error')}
  finally{this.busy=false;button.disabled=false}
 }
 async forgot(){
  const resending=this.mode==='recovery-code';
  if(this.busy||(resending&&Date.now()<this.resendAt))return;
  const identifier=(resending?this.recoveryIdentifier:this.$('accountEmail').value).trim();
  if(identifier.length<3){this.status('Enter your email or username above, then choose Forgot password.','error');this.$('accountEmail').focus();return}
  const client=this.getClient();
  if(!client){this.status('Account connection is still starting. Please retry.','error');return}
  const button=this.$(resending?'recoveryCodeResend':'accountForgot');
  this.busy=true;button.disabled=true;this.status('Requesting a reset code…');
  try{
   await accountEndpoint(client,'recover',{identifier,redirect_to:this.redirect()});
   this.busy=false;this.setMode('recovery-code');
   this.recoveryIdentifier=identifier;
   this.$('recoveryCode').value='';this.renderRecoveryCode();this.$('recoveryCode').focus();
   this.startResendTimer();
   this.status(resending?'If eligible, a new code has been sent.':'');
  }catch(error){this.status(authMessage(error),'error');button.disabled=false}
  finally{this.busy=false;if(!resending)button.disabled=false}
 }
}
