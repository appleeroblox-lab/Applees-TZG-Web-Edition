import assert from 'node:assert/strict';import fs from 'node:fs/promises';const {createHandler}=await import('data:text/javascript;base64,'+Buffer.from(await fs.readFile('supabase/functions/account-auth/index.ts','utf8')).toString('base64'));
const origin='https://appleeroblox-lab.github.io',env=name=>({SUPABASE_URL:'https://project.test',SUPABASE_SERVICE_ROLE_KEY:'server-only',SUPABASE_ANON_KEY:'browser-key'})[name];
function fixture({internal=true,available=true,rate=true,register=true,wrong=false,confirmed=true,pending=null}={}){const calls=[];let email=internal?'internal@accounts.tzg.invalid':'old@example.test';const handler=createHandler({env,fetcher:async(url,options)=>{const path=new URL(url).pathname,body=options.body?JSON.parse(options.body):null;calls.push({path,body,authorization:options.headers.Authorization});let value={};let status=200;if(path.endsWith('/tzg_auth_rate'))value=rate;else if(path.endsWith('/tzg_username_available'))value=available;else if(path.endsWith('/tzg_auth_lookup'))value={user_id:'user',email,email_confirmed:confirmed};else if(path.endsWith('/tzg_auth_register')){if(!register){status=400;value={message:'registration failed'}}else value=true}else if(path==='/auth/v1/admin/users')value={id:'user',email:body.email};else if(path==='/auth/v1/token'){if(wrong){status=400;value={message:'Invalid login credentials'}}else value={access_token:'session-only',refresh_token:'refresh-only',user:{id:'user',email}}}else if(path==='/auth/v1/user'&&options.method==='GET')value={id:'user',email,new_email:pending};else if(path==='/auth/v1/verify'&&body?.type==='recovery')value={access_token:'test-access',refresh_token:'test-refresh'};else if(path==='/auth/v1/verify'&&body?.type==='email_change'&&body?.email){value=body.email===pending?{access_token:'verified-access',refresh_token:'verified-refresh',user:{id:'user',email:pending}}:{message:'One confirmation remains'};}else if(path==='/auth/v1/admin/generate_link')value={hashed_token:'old-internal-inbox-proof'};else if(path==='/auth/v1/admin/users/user'&&options.method==='PUT'){email=body.email;value={id:'user',email}}return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}})}});return {calls,async request(body,token='user-jwt',customOrigin=origin){const response=await handler(new Request('https://project.test/functions/v1/account-auth',{method:'POST',headers:{origin:customOrigin,authorization:'Bearer '+token,'content-type':'application/json','x-forwarded-for':'127.0.0.1'},body:JSON.stringify(body)}));return {status:response.status,body:await response.json()}}}}
let f=fixture();let r=await f.request({action:'signup',username:'new_user',display_name:'New Player',password:'safe-test-password',date_of_birth:'2000-02-29'});assert.equal(r.status,200);assert.equal(r.body.session.access_token,'session-only');assert(!JSON.stringify(r).includes('server-only'));const created=f.calls.find(c=>c.path==='/auth/v1/admin/users');assert(created.body.email.endsWith('@accounts.tzg.invalid'));assert(created.body.email_confirm);assert(!('date_of_birth' in created.body.user_metadata));assert(f.calls.some(c=>c.path.endsWith('/tzg_auth_register')&&c.body.p_date==='2000-02-29'));
f=fixture();r=await f.request({action:'signup',username:'new_user',display_name:'New',password:'safe-test-password',date_of_birth:'2001-02-29'});assert.equal(r.status,400);assert(!f.calls.some(c=>c.path==='/auth/v1/admin/users'));
f=fixture({register:false});await f.request({action:'signup',username:'new_user',display_name:'New',password:'safe-test-password',date_of_birth:'2000-02-29'});assert(f.calls.some(c=>c.path==='/auth/v1/admin/users/user'&&c.body===null),'failed registration rolls back only the newly created account');
f=fixture({wrong:true});r=await f.request({action:'login',identifier:'existing_user',password:'wrong'});assert.equal(r.status,400);assert.equal(r.body.error,'Incorrect email, username or password.');assert(!JSON.stringify(r).includes('internal@'));
f=fixture({rate:false});assert.equal((await f.request({action:'login',identifier:'existing_user',password:'wrong'})).status,429);
f=fixture();r=await f.request({action:'email_start',email:'new@example.test',redirect_to:origin+'/Applees-TZG-Web-Edition/index.html'});assert.equal(r.status,200);assert(f.calls.some(c=>c.path==='/auth/v1/admin/generate_link'&&c.body.type==='email_change_current'));assert(f.calls.some(c=>c.path==='/auth/v1/verify'&&c.body.token_hash==='old-internal-inbox-proof'));assert(!f.calls.some(c=>c.body?.type==='email_change_new'),'never auto-verify the real inbox');
f=fixture({internal:false});r=await f.request({action:'email_start',email:'new@example.test',password:'current-password',redirect_to:origin+'/'});assert.equal(r.status,200);assert(!f.calls.some(c=>c.path==='/auth/v1/admin/generate_link'));assert(f.calls.some(c=>c.path==='/auth/v1/logout'),'reauthentication session is revoked');assert.equal((await f.request({action:'email_remove'})).status,400);assert.equal((await f.request({action:'email_start',email:'new@example.test',password:'current-password',redirect_to:'https://evil.test/'})).status,400);
f=fixture();assert.equal((await f.request({action:'login'},'','https://evil.test')).status,403);
const customOrigin='https://applees-tzg-web-edition.space';
const preflight=await createHandler({env})(new Request('https://project.test/functions/v1/account-auth',{method:'OPTIONS',headers:{origin:customOrigin,'access-control-request-method':'POST','access-control-request-headers':'authorization,apikey,content-type,x-client-info'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),customOrigin);
f=fixture();assert.equal((await f.request({action:'signup',username:'new_custom',display_name:'New',password:'safe-test-password',date_of_birth:'2000-02-29'},'',customOrigin)).status,200);
f=fixture();assert.equal((await f.request({action:'email_start',email:'new@example.test',redirect_to:customOrigin+'/'},'user-jwt',customOrigin)).status,200);
for(const rejected of ['https://applees-tzg-web-edition.space.evil.test','http://applees-tzg-web-edition.space','null']){f=fixture();assert.equal((await f.request({action:'login'},'',rejected)).status,403);assert.equal(f.calls.length,0)}
f=fixture({internal:false});
r=await f.request({action:'recover_verify',identifier:'existing_user',code:'123456'});
assert.deepEqual(r,{status:200,body:{session:{access_token:'test-access',refresh_token:'test-refresh'}}});
assert.deepEqual(f.calls.find(c=>c.path==='/auth/v1/verify').body,{email:'old@example.test',token:'123456',type:'recovery'});
assert(f.calls.some(c=>c.body?.p_key?.startsWith('recover-code:')&&c.body.p_seconds===600));
f=fixture();
r=await f.request({action:'recover_verify',identifier:'existing_user',code:'123456'});
assert.equal(r.status,400);
assert(!f.calls.some(c=>c.path==='/auth/v1/verify'));
for(const options of [{internal:false,confirmed:false},{internal:true,confirmed:true}]){
 f=fixture(options);
 r=await f.request({action:'recover',identifier:'existing_user'});
 assert.deepEqual(r,{status:200,body:{ok:true}});
 assert(!f.calls.some(c=>c.path==='/auth/v1/recover'));
}
f=fixture({internal:false,pending:'new@example.test'});
r=await f.request({action:'email_verify',inbox:'current',code:'123456'});
assert.deepEqual(r,{status:200,body:{verified:false}});
assert.deepEqual(f.calls.find(c=>c.path==='/auth/v1/verify').body,{email:'old@example.test',token:'123456',type:'email_change'});
r=await f.request({action:'email_verify',inbox:'new',email:'unrelated@example.test',code:'654321'});
assert.deepEqual(r,{status:200,body:{verified:true,session:{access_token:'verified-access',refresh_token:'verified-refresh'}}});
assert.equal(f.calls.at(-1).body.email,'new@example.test');
f=fixture({internal:true,pending:'new@example.test'});
r=await f.request({action:'email_verify',inbox:'current',code:'123456'});
assert.equal(r.status,400);
assert(!f.calls.some(c=>c.path==='/auth/v1/verify'));
console.log('PASS Edge auth: private identity lookup, signup validation/rollback, generic credential errors, rate limiting, official-domain CORS/redirects, hostile-origin denial, password reauthentication and real-email verification cannot be bypassed.');
