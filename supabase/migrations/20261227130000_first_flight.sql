begin;
-- One training record per registered account, including pre-release accounts.
create table if not exists tzg_private.first_flight(
 user_id uuid primary key references auth.users(id) on delete cascade,
 step int not null default 0 check(step between 0 and 64),
 baseline jsonb not null default '{}'::jsonb, cargo text, claimed_at timestamptz, last_mutation uuid, receipt jsonb,
 bonus_fp int not null default 500 check(bonus_fp between 0 and 10000),
 bonus_rc int not null default 50 check(bonus_rc between 0 and 1000)
);
alter table tzg_private.first_flight enable row level security;
revoke all on tzg_private.first_flight from public,anon,authenticated;
create or replace function tzg_private.enrol_flight() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(new.is_anonymous,false) then
  insert into tzg_private.first_flight(user_id) values(new.id) on conflict do nothing;
 end if;
 return new;
end;$$;
revoke all on function tzg_private.enrol_flight() from public,anon,authenticated;
drop trigger if exists enrol_first_flight on auth.users;
create trigger enrol_first_flight after insert on auth.users for each row execute function tzg_private.enrol_flight();

insert into tzg_private.first_flight(user_id)
select id from auth.users where not coalesce(is_anonymous,false)
on conflict (user_id) do nothing;

create or replace function public.tzg_training_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player();
begin
 return coalesce((select jsonb_build_object('step',step,'baseline',baseline,'cargo',cargo,'reward',jsonb_build_object('fp',bonus_fp,'rc',bonus_rc))
 from tzg_private.first_flight where user_id=uid),'{}'::jsonb);
end;$$;

create or replace function public.tzg_training_step(p_step int) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player(); t tzg_private.first_flight; items jsonb; material text;
begin
 select * into strict t from tzg_private.first_flight where user_id=uid for update;
 if p_step is null or p_step<0 or p_step>62 or p_step=14 then raise invalid_parameter_value; end if;
 if p_step<t.step then return jsonb_build_object('step',t.step);end if;
 if p_step<>t.step then raise invalid_parameter_value;end if;
 select inventory into strict items from tzg_private.player_saves where user_id=uid;
 if p_step in (8,42) then
  select coalesce(jsonb_object_agg(a->>'type',(a->>'qty')::int),'{}'::jsonb) into t.baseline
  from jsonb_array_elements(items) a where a->>'body'=(case when p_step=8 then 'Earth' else 'Moon' end);
  t.cargo:=null;
 elsif p_step in (9,43) then
  select a->>'type' into material from jsonb_array_elements(items) a
    where a->>'body'=(case when p_step=9 then 'Earth' else 'Moon' end)
    and (a->>'qty')::int>coalesce((t.baseline->>(a->>'type'))::int,0) and a->>'type' not like '%-%' order by a->>'type' limit 1;
  if material is null then raise invalid_parameter_value using message='Missing mined cargo';end if;
  t.cargo:=material;
 elsif p_step=17 and not exists(select 1 from jsonb_array_elements(items) a where a->>'type'='concrete-gray' and (a->>'qty')::int>=5) then
  raise invalid_parameter_value using message='Craft Gray Concrete';
 elsif p_step=22 and not exists(select 1 from tzg_private.system_unlocks where user_id=uid and system='Proxima') then
  raise invalid_parameter_value using message='Missing system unlock';
 elsif p_step=62 and (t.cargo is null or exists(select 1 from jsonb_array_elements(items) a where a->>'body'='Moon' and a->>'type'=t.cargo and (a->>'qty')::int>coalesce((t.baseline->>t.cargo)::int,0))) then
  raise invalid_parameter_value using message='Sell lunar cargo first';
 end if;
 update tzg_private.first_flight set step=p_step+1,baseline=t.baseline,cargo=t.cargo where user_id=uid;
 return jsonb_build_object('step',p_step+1);
end;$$;

create or replace function public.tzg_training_advance(p_step int,p_expected_revision bigint,p_mutation uuid) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player(); t tzg_private.first_flight; s tzg_private.player_saves; result jsonb;
begin
 if p_step is null or p_step not in (14,63) or p_mutation is null then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,160));
 select * into strict t from tzg_private.first_flight where user_id=uid for update;
 if t.last_mutation=p_mutation and t.step=p_step+1 then return t.receipt;end if;
 if t.step<>p_step or t.claimed_at is not null then raise invalid_parameter_value;end if;
 select * into strict s from tzg_private.player_saves where user_id=uid for update;
 if s.revision is distinct from p_expected_revision then raise exception using errcode='40001',message='CLOUD_CONFLICT';end if;
 if p_step=14 then
  if t.cargo is null or exists(select 1 from jsonb_array_elements(s.inventory) a where a->>'body'='Earth' and a->>'type'=t.cargo and (a->>'qty')::int>coalesce((t.baseline->>t.cargo)::int,0)) then
   raise invalid_parameter_value using message='Sell Earth cargo first';
  end if;
  if not exists(select 1 from jsonb_array_elements(s.inventory) a where a->>'type'='quartz') then
   s.inventory:=s.inventory||jsonb_build_array(jsonb_build_object('body','Earth','type','quartz','qty',1));
  end if;
  s.fp:=greatest(s.fp,1300);s.rc:=greatest(s.rc,250);
 else
  s.fp:=s.fp+t.bonus_fp;s.rc:=s.rc+t.bonus_rc;
 end if;
 update tzg_private.player_saves set inventory=s.inventory,fp=s.fp,rc=s.rc,revision=revision+1,updated_at=now()
 where user_id=uid returning * into s;
 result:=jsonb_build_object('step',p_step+1,'revision',s.revision,'state',jsonb_build_object('fp',s.fp,'rc',s.rc,'inventory',s.inventory));
 update tzg_private.first_flight set step=p_step+1,last_mutation=p_mutation,receipt=result,
 claimed_at=case when p_step=63 then now() end where user_id=uid;
 return result;
end;$$;
revoke all on function public.tzg_training_state(),public.tzg_training_step(int),public.tzg_training_advance(int,bigint,uuid) from public,anon,authenticated;
grant execute on function public.tzg_training_state(),public.tzg_training_step(int),public.tzg_training_advance(int,bigint,uuid) to authenticated;
commit;
