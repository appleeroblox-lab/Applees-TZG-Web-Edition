-- The first_flight_all_accounts migration enrolled the pre-existing cohort.
-- Never infer account age from whether a player was online during a release.
update tzg_private.first_flight t
set skip_eligible = (u.created_at < timestamptz '2026-12-27 14:50:52+00')
from auth.users u
where u.id=t.user_id and t.step < 63 and t.skipped_at is null and t.claimed_at is null;

-- Stored IDs 18-23 were moved after the lunar return. ID 28 is the first
-- space map step, entered after 22 completed steps on the current route.
create or replace function tzg_private.flight_skip_allowed(stage int, legacy boolean, v2 boolean)
returns boolean language sql immutable set search_path='' as $$
 select stage between 5 and 62 and (legacy or stage>=28 or (v2 and stage between 18 and 23))
$$;
revoke all on function tzg_private.flight_skip_allowed(int,boolean,boolean) from public,anon,authenticated;

create or replace function public.tzg_training_state_v2() returns jsonb
 language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player();
begin
 update tzg_private.first_flight set step=case when step between 18 and 23 then 24 else step end,route_v2=true
 where user_id=uid and not route_v2;
 return public.tzg_training_state() || coalesce((
  select jsonb_build_object('skipAfter',case when skip_eligible then 5 else 22 end,
                            'canSkip',tzg_private.flight_skip_allowed(step,skip_eligible,route_v2),
                            'skipped',skipped_at is not null)
  from tzg_private.first_flight where user_id=uid),'{}'::jsonb);
end;$$;

create or replace function public.tzg_training_skip() returns jsonb
 language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player(); t tzg_private.first_flight;
begin
 select * into strict t from tzg_private.first_flight where user_id=uid for update;
 if t.skipped_at is not null then return jsonb_build_object('step',64,'skipped',true); end if;
 if not tzg_private.flight_skip_allowed(t.step,t.skip_eligible,t.route_v2) or t.claimed_at is not null then
  raise insufficient_privilege using message='Tutorial skip unavailable';
 end if;
 update tzg_private.first_flight set step=64,skipped_at=now(),skip_eligible=false,
   baseline='{}'::jsonb,cargo=null,last_mutation=null,receipt=null where user_id=uid;
 return jsonb_build_object('step',64,'skipped',true);
end;$$;
revoke all on function public.tzg_training_skip(),public.tzg_training_state_v2() from public,anon;
grant execute on function public.tzg_training_skip(),public.tzg_training_state_v2() to authenticated;
