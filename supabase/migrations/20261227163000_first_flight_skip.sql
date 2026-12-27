-- One-time eligibility snapshot. New enrollments default to mandatory training.
alter table tzg_private.first_flight
  add column skip_eligible boolean not null default false,
  add column skipped_at timestamptz,
  add constraint first_flight_skipped_without_reward check
    (skipped_at is null or (step=64 and claimed_at is null));
update tzg_private.first_flight set skip_eligible=true
 where step between 1 and 62 and claimed_at is null;

create or replace function public.tzg_training_state_v2() returns jsonb
 language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player();
begin
 update tzg_private.first_flight set step=case when step between 18 and 23 then 24 else step end,route_v2=true
 where user_id=uid and not route_v2;
 return public.tzg_training_state() || coalesce((
  select jsonb_build_object('canSkip',skip_eligible and step between 1 and 62,
                            'skipped',skipped_at is not null)
  from tzg_private.first_flight where user_id=uid),'{}'::jsonb);
end;$$;

create or replace function public.tzg_training_skip() returns jsonb
 language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player(); t tzg_private.first_flight;
begin
 select * into strict t from tzg_private.first_flight where user_id=uid for update;
 if t.skipped_at is not null then return jsonb_build_object('step',64,'skipped',true); end if;
 if not t.skip_eligible or t.step not between 1 and 62 or t.claimed_at is not null then
  raise insufficient_privilege using message='Tutorial skip unavailable';
 end if;
 update tzg_private.first_flight set step=64,skipped_at=now(),skip_eligible=false,
   baseline='{}'::jsonb,cargo=null,last_mutation=null,receipt=null where user_id=uid;
 return jsonb_build_object('step',64,'skipped',true);
end;$$;
revoke all on function public.tzg_training_skip(),public.tzg_training_state_v2() from public,anon,authenticated;
grant execute on function public.tzg_training_skip(),public.tzg_training_state_v2() to authenticated;
