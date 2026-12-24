import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {motionIssue} from '../public/singularity-motion.js';
import {validateSnapshot,checkedGameVersion} from '../public/singularity.js';
assert.equal(checkedGameVersion(JSON.parse(readFileSync('public/source-manifest.json'))),324);
assert.equal(checkedGameVersion(null),undefined);
assert.throws(()=>checkedGameVersion({files:['game.js'],version:'invalid'}));
const pose={time:0,group:'body:Earth',mode:'foot',q:[0,0,0,1],state:'run',pos:[0,0,0]};
const move={...pose,pos:[120,0,0]};
assert.equal(motionIssue(pose,move,100),'teleport');
assert.equal(motionIssue(pose,{...move,pos:[30,0,0]},200),'speed');
assert.equal(motionIssue(pose,move,5000),null);
assert.equal(motionIssue(pose,{...move,mode:'ship',state:'warp'},100),null);
assert.equal(motionIssue(pose,{...pose,state:'warp'},100),'state');
assert.equal(motionIssue(pose,{...pose,pos:[3,90,2]},150),null);
const snapshot={user_id:'a',fp:25,rc:5,revision:2,inventory:[]};
validateSnapshot(snapshot,'a');
assert.throws(()=>validateSnapshot(snapshot,'b'));
assert.throws(()=>validateSnapshot({...snapshot,rc:-1},'a'));
const db=new PGlite();
const id=crypto.randomUUID();
await db.exec(`
create role anon;create role authenticated;
create schema auth;create schema tzg_private;
create function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select '{"session_id":"first"}'::jsonb$$;
create function tzg_private.require_player() returns uuid language sql as $$select auth.uid()$$;
create function tzg_private.achievement_observe(p_run uuid,p_seq bigint,p_sample jsonb,p_action jsonb)
returns jsonb language plpgsql as $$
begin
 if p_sample ? 'fp' then raise invalid_parameter_value using message='Achievement counters cannot be submitted';end if;
 raise invalid_parameter_value using message='Surface movement exceeded its validated speed budget';
end$$;
create table tzg_private.player_saves(user_id uuid primary key,fp bigint default 0,rc bigint default 0,revision bigint default 0,last_mutation uuid,inventory jsonb default '[]');
create table tzg_private.achievement_rules(key text,data jsonb);
insert into tzg_private.achievement_rules values ('resources','[{"id":"iron","fp":50,"rc":2}]');
create function tzg_private.achievement_player_save(p_account uuid,p_expected_revision bigint,p_mutation uuid,p_state jsonb) returns jsonb language sql as $$select '{"ok":true}'::jsonb$$;
`);
for(const signature of ['chat_send(p_body text,p_mutation uuid)','chat_send_image(p_body text,p_image text,p_mutation uuid)','social_send(p_room uuid,p_body text,p_image text,p_mutation uuid)','guest_chat_send(p_visitor uuid,p_body text,p_mutation uuid)',"message_change(p_kind text,p_message bigint,p_action text,p_body text default '',p_image text default null,p_replace_image boolean default false)"]){
 await db.exec("create function public.tzg_"+signature+" returns jsonb language sql as $$select '{\"ok\":true}'::jsonb$$");
}
await db.exec(readFileSync(new URL('../supabase/migrations/20261224000100_achievements_singularity.sql',import.meta.url),'utf8'));
await db.exec(`create function tzg_private.clean_text(p_text text,p_max integer) returns text language plpgsql as $$
begin
 if p_text='test-filter-block' then raise invalid_parameter_value using message='Text blocked by the language filter. Please rephrase.';end if;
 if p_text='test-unrelated' then raise invalid_parameter_value using message='Other validation failure';end if;
 return p_text;
end$$`);
await db.exec(readFileSync(new URL('../supabase/migrations/20261224080000_achievements_singularity_chat.sql',import.meta.url),'utf8'));
const rpc=async(sql,args=[])=>(await db.query('select '+sql+' result',args)).rows[0].result;
const chat=(body,key=crypto.randomUUID())=>rpc('public.tzg_chat_send($1,$2)',[body,key]);
const save=(fp,rc)=>rpc('public.tzg_player_save($1,0,$2,$3)',[id,crypto.randomUUID(),JSON.stringify({inventory:[],fp,rc})]);
assert((await save(0,5)).ok);
await db.exec(`update tzg_private.player_saves set inventory='[{"type":"iron","qty":2}]'`);
assert((await save(100,4)).ok);
assert((await chat('Explore Earth')).ok);
await assert.rejects(rpc(`tzg_private.achievement_observe($1,1,'{"mode":"manual"}')`,[id]),/speed budget/);
const key=crypto.randomUUID();
assert.equal((await chat('မင်းသေလိုက်',key)).singularity.count,1);
assert.equal((await chat('မင်းသေလိုက်',key)).singularity.count,1);
assert.equal((await save(101,4)).singularity.count,2);
assert.equal((await chat('k.i.l.l​ yourself')).singularity.count,3);
await assert.rejects(chat('hello'),/sign in again/);
await db.exec(`create or replace function auth.jwt() returns jsonb language sql as $$select '{"session_id":"second"}'::jsonb$$`);
assert.equal((await chat('死ねよ')).singularity.count,1);
assert.equal((await chat('ไปตายซะ')).singularity.count,2);
assert.equal((await chat('ferme ta gueule')).singularity.count,3);
for(let i=0;i<4;i++){
 const r=await rpc('public.tzg_guest_chat_send($1,$2,$3)',[id,'repeat this',crypto.randomUUID()]);
 if(i===3)assert.equal(r.singularity.reason,'spam');else assert(r.ok);
}
assert.equal(await rpc('(select count(*)::int from tzg_private.sg_events)'),7);
await db.exec(`create or replace function auth.jwt() returns jsonb language sql as $$select '{"session_id":"third"}'::jsonb$$`);
assert.equal((await rpc(`tzg_private.achievement_observe($1,2,'{"fp":4}')`,[id])).singularity.reason,'state');
await assert.rejects(chat('test-unrelated'),/Other validation failure/);
const blockedId=crypto.randomUUID();
for(let i=0;i<2;i++){
 const response=await chat('test-filter-block',blockedId);
 assert.equal(response.filterMessage,'Text blocked by the language filter. Please rephrase.');
 assert.equal(response.singularity.count,2);
}
assert.equal((await chat('test-filter-block')).singularity.count,3);
await assert.rejects(chat('hello'),/sign in again/);
await db.close();
console.log('PASS Singularity movement, snapshots, SQL guards, chat, duplicate requests, reset and session revocation');
