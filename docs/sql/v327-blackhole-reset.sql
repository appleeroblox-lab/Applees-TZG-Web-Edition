-- This bounded correction is independent of future unlocks, including retries.
-- Keep the original grants for recovery. Do not change balances or purchases.
begin;
set local lock_timeout='4s';
create table if not exists tzg_private.blackhole_beta_grants(
 user_id uuid not null references auth.users(id) on delete cascade,
 system text not null, unlocked_at timestamptz not null,
 archived_at timestamptz not null default now(),
 primary key(user_id,system)
);
alter table tzg_private.blackhole_beta_grants enable row level security;
revoke all on tzg_private.blackhole_beta_grants from public,anon,authenticated;
lock table tzg_private.system_unlocks in share row exclusive mode;
do $reset$
declare n integer;
begin
 with affected as (
  select user_id from tzg_private.system_unlocks
  where system='TON 618' and unlocked_at=timestamptz '2026-12-25 09:43:38.272631+00'
 ), archived as (
  insert into tzg_private.blackhole_beta_grants(user_id,system,unlocked_at)
  select u.user_id,u.system,u.unlocked_at from tzg_private.system_unlocks u join affected using(user_id)
  where u.system in ('Sagittarius A*','Cygnus X-1','V404 Cygni','M87*','TON 618')
    and u.unlocked_at<=timestamptz '2026-12-25 09:43:38.272631+00'
  on conflict do nothing returning user_id,system,unlocked_at
 )
 delete from tzg_private.system_unlocks u using archived a
 where (u.user_id,u.system,u.unlocked_at)=(a.user_id,a.system,a.unlocked_at);
 get diagnostics n=row_count;
 if n not in (0,5) then raise exception 'Unexpected beta grant count %',n;end if;
 if n=0 then return;end if;
 insert into tzg_private.inbox_announcements(id,title,description,fp,rc,send_at,audience)
 select 'f93913cf-f505-4454-88b1-53ae881e29fc','TON 618 unlock refund',
 'A bug let you unlock TON 618 before the other black holes. We reset your five black hole unlocks. Claim your full TON 618 payment here, then start with Sagittarius A*. Your other systems are unchanged.',
 10000,2500,now(),array[g.user_id]
 from tzg_private.blackhole_beta_grants g
 where g.system='TON 618' and exists(
  select 1 from tzg_private.system_unlock_mutations m
  where m.user_id=g.user_id and m.system=g.system and m.result->>'charged'='true'
 );
 get diagnostics n=row_count;
 if n<>1 then raise exception 'Expected one paid TON 618 grant';end if;
end;
$reset$;
commit;
