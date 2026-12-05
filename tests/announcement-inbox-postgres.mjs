import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key,email text,created_at timestamptz default now(),email_confirmed_at timestamptz,phone_confirmed_at timestamptz,is_anonymous boolean default false,raw_user_meta_data jsonb default '{}');create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id) on delete cascade,created_at timestamptz default now());create table auth.identities(user_id uuid references auth.users(id) on delete cascade,provider text);create function auth.uid() returns uuid language sql stable as $$select(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select nullif(current_setting('request.jwt.claims',true),'')::jsonb$$;grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;create schema cron;create table cron.job(jobname text primary key,schedule text,command text);create function cron.schedule(text,text,text) returns bigint language plpgsql as $$begin insert into cron.job values($1,$2,$3) on conflict(jobname) do update set schedule=excluded.schedule,command=excluded.command;return 1;end;$$;`);
for(const file of (await fs.readdir('supabase/migrations')).filter(f=>!f.includes('mobile_push')).sort()){let sql=await fs.readFile('supabase/migrations/'+file,'utf8');sql=sql.replace(/create extension if not exists pg_cron[^;]*;/gi,'');try{await db.exec(sql)}catch(e){throw Error(file+': '+e.message)}}


const seed = ['1', '2', '3'].map(n => '20261206-0000-4000-8000-00000000000' + n);
const admin = crypto.randomUUID();
const player = crypto.randomUUID();
const other = crypto.randomUUID();
const guest = crypto.randomUUID();
const sessions = new Map();

for (const [id, name, joined] of [
 [admin, 'inbox_admin', '2026-12-05T00:00:00Z'],
 [player, 'inbox_player', '2026-12-06T02:00:00Z'],
 [other, 'inbox_other', '2026-12-07T02:00:00Z'],
 [guest, 'inbox_guest', '2026-12-05T00:00:00Z']
]) {
 await db.query(`insert into auth.users(id,email,created_at,email_confirmed_at,is_anonymous,raw_user_meta_data)
  values($1,$2,$3,now(),$4,$5)`, [id, name + '@example.test', joined, id === guest, {username: name, display_name: name}]);
 const session = crypto.randomUUID();
 sessions.set(id, session);
 await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [session, id]);
}

const rpc = async (name, args = []) => (await db.query(
 'select public.' + name + '(' + args.map((_, index) => '$' + (index + 1)).join(',') + ') result', args
)).rows[0].result;
async function login(id) {
 await db.exec('reset role');
 await db.query("select set_config('request.jwt.claims',$1,false)", [
  JSON.stringify(id ? {sub: id, session_id: sessions.get(id)} : {})
 ]);
 await db.exec('set role ' + (id ? 'authenticated' : 'anon'));
}
const list = () => rpc('tzg_inbox_list');
const claim = (id, revision, mutation = crypto.randomUUID()) => rpc('tzg_inbox_claim', [id, revision, mutation]);
const debug = (action, data = {}) => rpc('tzg_debug_inbox', [action, data]);
const announcement = (id, overrides = {}) => ({
 id, title: 'Test announcement', description: 'Message from the development team.',
 scope: 'all', ...overrides
});

await db.query('insert into tzg_private.debug_admins(user_id) values($1)', [admin]);
assert.equal((await db.query("select schedule from cron.job where jobname='tzg-announcement-inbox-cleanup'")).rows[0].schedule, '23 * * * *');
assert.deepEqual((await db.query('select id, fp, rc from tzg_private.inbox_announcements order by id')).rows,
 [[1000, 250], [1500, 500], [18000, 1800]].map(([fp, rc], i) => ({id: seed[i], fp, rc})));

// Shift delivery into the past without moving the birthday audience cutoff.
await db.exec("update tzg_private.inbox_announcements set send_at = now() - interval '2 days'");
await login(null);
await assert.rejects(list(), /permission denied/);
await assert.rejects(rpc('tzg_inbox_read', [seed[0]]), /permission denied/);
await assert.rejects(claim(seed[0], 0), /permission denied/);
await login(guest);
assert.deepEqual(await list().catch(error => {
 assert.match(error.message, /sign in/i);
 return [];
}), []);
await assert.rejects(rpc('tzg_inbox_read', [seed[0]]), /sign in|unavailable/i);
await assert.rejects(claim(seed[0], 0), /sign in|before claiming|unavailable/i);

await login(player);
await rpc('tzg_player_session_start');
const wallet = await rpc('tzg_player_load');
assert.equal((await list()).length, 3);
await assert.rejects(debug('list'), /Developer access/);
await assert.rejects(db.exec('select * from tzg_private.inbox_claims'), /permission denied/);

await db.exec('reset role');
await db.query("update auth.users set created_at = now() - interval '1 day' where id = $1", [player]);

const targeted = crypto.randomUUID();
const plain = crypto.randomUUID();
const scheduled = crypto.randomUUID();
await login(admin);
await debug('save', announcement(targeted, {scope: 'specific', audience: [player], fp: 9, rc: 4}));
await debug('save', announcement(plain));
await debug('save', announcement(scheduled, {send_at: '2099-12-06T00:00:00Z', fp: 1}));
await debug('save', announcement(scheduled, {send_at: '2099-12-07T00:00:00Z', fp: 2, title: 'Edited schedule'}));
await debug('save', announcement(targeted, {title: 'Edited delivered title', fp: 10000, rc: 10000}));
await assert.rejects(debug('save', announcement(crypto.randomUUID(), {fp: -1})), /check constraint/);

await login(other);
await rpc('tzg_player_session_start');
const otherWallet = await rpc('tzg_player_load');
const otherRows = await list();
assert.ok(!otherRows.some(row => [seed[2], targeted, scheduled].includes(row.id)));
assert.ok(otherRows.some(row => row.id === seed[0]));
await assert.rejects(claim(targeted, otherWallet.revision), /unavailable/);

await login(player);
assert.ok(!(await list()).some(row => row.id === scheduled));
const readAt = await rpc('tzg_inbox_read', [seed[0]]);
assert.deepEqual(await rpc('tzg_inbox_read', [seed[0]]), readAt);
await rpc('tzg_inbox_read', [plain]);
await assert.rejects(claim(plain, wallet.revision), /unavailable/);
await assert.rejects(claim(targeted, wallet.revision + 1), /CLOUD_CONFLICT/);
const mutation = crypto.randomUUID();
const result = await claim(targeted, wallet.revision, mutation);
assert.equal(result.revision, wallet.revision + 1);
assert.equal(result.state.fp, wallet.fp + 9);
assert.equal(result.state.rc, wallet.rc + 4);
assert.deepEqual(await claim(targeted, wallet.revision, mutation), result);
await assert.rejects(claim(targeted, result.revision), /already claimed/);
await assert.rejects(rpc('tzg_player_save', [player, wallet.revision, crypto.randomUUID(),
 {fp: wallet.fp, rc: wallet.rc, inventory: wallet.inventory}]), /CLOUD_CONFLICT/);

await db.exec('reset role');
const secondDevice = crypto.randomUUID();
await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [secondDevice, player]);
sessions.set(player, secondDevice);
await login(player);
await rpc('tzg_player_session_start');
const secondWallet = await rpc('tzg_player_load');
assert.equal(secondWallet.fp, result.state.fp);
const secondInbox = await list();
assert.deepEqual(new Date(secondInbox.find(row => row.id === seed[0]).read_at), readAt);
assert.ok(secondInbox.find(row => row.id === targeted).claimed_at);
await assert.rejects(claim(targeted, secondWallet.revision), /already claimed/);

const welcomeReward = await claim(seed[0], secondWallet.revision);
await claim(seed[1], welcomeReward.revision);
await db.exec('reset role');
// Simulate a message already cleaned up before the retention migration.
await db.query('delete from tzg_private.inbox_reads where user_id = $1 and announcement_id = $2', [player, seed[1]]);
await db.query('insert into tzg_private.inbox_expired (user_id, announcement_id) values ($1, $2)', [player, seed[1]]);
await db.query(`update tzg_private.inbox_reads set read_at = now() - interval '8 days'
 where user_id = $1 and announcement_id in ($2,$3)`, [player, seed[0], plain]);
await db.query("update tzg_private.inbox_claims set claimed_at = now() - interval '8 days' where user_id = $1", [player]);
await login(player);
const expiredBeforeCleanup = await list();
for (const id of seed.slice(0, 2)) {
 assert.ok(expiredBeforeCleanup.some(row => row.id === id && row.read_at && row.claimed_at));
}
assert.ok(expiredBeforeCleanup.some(row => row.id === seed[2] && !row.read_at));
assert.ok(!expiredBeforeCleanup.some(row => [targeted, plain].includes(row.id)));

await db.exec('reset role');
await db.exec('select tzg_private.inbox_cleanup(); select tzg_private.inbox_cleanup()');
assert.equal((await db.query('select count(*)::int total from tzg_private.inbox_claims')).rows[0].total, 3);
assert.equal((await db.query('select count(*)::int total from tzg_private.inbox_expired')).rows[0].total, 3);
assert.equal((await db.query('select count(*)::int total from tzg_private.inbox_reads')).rows[0].total, 1);

await login(player);
assert.deepEqual(await list(), expiredBeforeCleanup);
await assert.rejects(claim(targeted, secondWallet.revision), /already claimed/);
await login(admin);
const adminList = await debug('list');
assert.equal(adminList.find(row => row.id === targeted).claims, 1);
assert.equal(adminList.find(row => row.id === targeted).reads, 1);
assert.equal(adminList.find(row => row.id === plain).reads, 1);
await db.exec('reset role');
await db.query("update tzg_private.inbox_announcements set send_at = now() where id = $1", [scheduled]);
await login(player);
assert.equal((await list()).find(row => row.id === scheduled).fp, 2);
await login(admin);
await debug('remove', {id: scheduled});
await login(player);
assert.ok(!(await list()).some(row => row.id === scheduled));
await db.close();
console.log('PASS Inbox RPC permissions, targeting, scheduling, wallet revisions, retry, device takeover, retention, cleanup and statistics');
