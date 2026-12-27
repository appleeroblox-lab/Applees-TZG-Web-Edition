create or replace function public.tzg_training_skip() returns jsonb
 language plpgsql security definer set search_path='' as $$
declare uid uuid:=tzg_private.require_player(); t tzg_private.first_flight;
begin
 select * into strict t from tzg_private.first_flight where user_id=uid for update;
 if t.skipped_at is not null then return jsonb_build_object('step',64,'skipped',true); end if;
 if not t.skip_eligible or t.step not between 5 and 62 or t.claimed_at is not null then
  raise insufficient_privilege using message='Tutorial skip unavailable';
 end if;
 update tzg_private.first_flight set step=64,skipped_at=now(),skip_eligible=false,
   baseline='{}'::jsonb,cargo=null,last_mutation=null,receipt=null where user_id=uid;
 return jsonb_build_object('step',64,'skipped',true);
end;$$;
revoke all on function public.tzg_training_skip(),public.tzg_training_state_v2() from public,anon,authenticated;
grant execute on function public.tzg_training_skip(),public.tzg_training_state_v2() to authenticated;
