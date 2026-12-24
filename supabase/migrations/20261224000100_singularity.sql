begin;
-- Events are private. No raw chat, device identifiers or tokens in the log.
create table tzg_private.sg_events(
 principal text not null, request_id uuid not null, reason text not null,
 strikes smallint not null check(strikes between 1 and 3),
 created timestamptz not null default clock_timestamp(),
 primary key(principal,request_id)
);
create table tzg_private.sg_state(
 principal text primary key, strikes smallint not null default 0,
 fingerprint text, last_request uuid, repeats int default 0, since timestamptz,
 visit_start timestamptz, visit_rc bigint default 0
);
create table tzg_private.sg_revoked(
 player uuid not null, sid text not null, primary key(player,sid)
);
revoke all on tzg_private.sg_events,tzg_private.sg_state,tzg_private.sg_revoked from public,anon,authenticated;

create function tzg_private.sg_warn(subject text,request uuid,kind text) returns jsonb
language plpgsql set search_path='' as $$
declare e tzg_private.sg_events; n int;
begin
 insert into tzg_private.sg_state(principal) values(subject) on conflict do nothing;
 select strikes+1 into n from tzg_private.sg_state where principal=subject for update;
 insert into tzg_private.sg_events(principal,request_id,reason,strikes)
 values(subject,request,kind,n) on conflict do nothing returning * into e;
 if found then
  update tzg_private.sg_state set strikes=n%3 where principal=subject;
  if n=3 and subject='u:'||auth.uid()::text then
   insert into tzg_private.sg_revoked values(auth.uid(),auth.jwt()->>'session_id') on conflict do nothing;
  end if;
 else
  select * into strict e from tzg_private.sg_events where principal=subject and request_id=request;
 end if;
 return jsonb_build_object('singularity',jsonb_build_object('id',request,'count',e.strikes,'reason',e.reason));
end$$;

-- Keep all existing account, moderation and session checks.
alter function tzg_private.require_player() rename to sg_original_player;
create function tzg_private.require_player() returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=tzg_private.sg_original_player();
begin
 if exists(select from tzg_private.sg_revoked where player=who and sid=auth.jwt()->>'session_id')
 then raise insufficient_privilege using message='Singularity: sign in again.'; end if;
 return who;
end$$;

create function tzg_private.sg_text(subject text,request uuid,body text) returns jsonb
language plpgsql set search_path='' as $$
declare compact text; s tzg_private.sg_state; stamp timestamptz:=clock_timestamp();
begin
 if subject is null or request is null or body is null or body='' then return null; end if;
 if length(body)>4096 then raise exception 'Message too long';end if;
 -- Preserve Thai and Myanmar marks. Fold common lookalikes and spacing.
 compact:=regexp_replace(translate(lower(normalize(body,NFKC)),'013457@$аесорхуі','oieastasaecopxyi'),
 '[^a-z0-9À-žぁ-ヿ一-鿿ก-๛က-႟]+','','g');
 compact:=regexp_replace(compact,'([a-z])\1{2,}','\1','g');
 if compact='' then return null;end if;
 if compact ~ '(ki+l+yourself|goanddie|fuckyou|youfuckingidiot|youreapieceofshit|youshoulddie|youareworthless|vatefairefoutre|vastefairefoutre|vatetuer|filsdepute|fermetagueule|^死ね$|死ねよ|お前死ね|くたばれ|ไปตายซะ|ไอ้ควาย|ไอ้เหี้ย|မင်းသေလိုက်|မင်းသေသွား|မအေလိုး|စောက်ရူး|ခွေးမသား|မင်းစောက်ပေါ|မင်းကိုသတ်မယ်|မင်းသေစမ်း)' then
  return tzg_private.sg_warn(subject,request,'chat');
 end if;
 insert into tzg_private.sg_state(principal) values(subject) on conflict do nothing;
 select * into s from tzg_private.sg_state where principal=subject for update;
 if exists(select from tzg_private.sg_events where principal=subject and request_id=request) then
  return tzg_private.sg_warn(subject,request,'spam');
 end if;
 if s.last_request=request then return null;end if;
 if s.fingerprint is distinct from md5(compact) or s.since<stamp-interval '25 seconds' then
  s.since:=stamp;s.repeats:=0;
 end if;
 update tzg_private.sg_state set fingerprint=md5(compact),last_request=request,
 repeats=s.repeats+1,since=s.since where principal=subject;
 if s.repeats>=3 and length(compact)>=6 and compact not in ('screenshot','gif','image') then return tzg_private.sg_warn(subject,request,'spam');end if;
 return null;
end$$;

-- Wrap the current RPC signatures, including default arguments. Execute old
-- implementations only as owner. An exception would roll back a warning.
do $install$
declare f record; subject text; request text; args text; source text; total int:=0;
begin
 for f in select oid,proname,pronargs,pg_get_function_arguments(oid) params,
 pg_get_function_identity_arguments(oid) identity_args from pg_proc
 where pronamespace='public'::regnamespace and proname in
 ('tzg_chat_send','tzg_chat_send_image','tzg_social_send','tzg_guest_chat_send','tzg_message_change')
 loop
  total:=total+1;
  subject:=case when f.proname='tzg_guest_chat_send' then $x$'g:'||p_visitor::text$x$
   else $x$'u:'||tzg_private.require_player()::text$x$ end;
  request:=case when f.proname='tzg_message_change' then
   $x$md5(p_kind||':'||p_message::text||':'||p_body||':'||floor(extract(epoch from now())/5)::text)::uuid$x$
   else 'p_mutation' end;
  select string_agg('$'||i,',' order by i) into args from generate_series(1,f.pronargs) i;
  execute format('alter function public.%I(%s) set schema tzg_private',f.proname,f.identity_args);
  execute format('revoke all on function tzg_private.%I(%s) from public,anon,authenticated',f.proname,f.identity_args);
  source:=format($body$
   declare event jsonb;
   begin
    if %s then
     event:=tzg_private.sg_text(%s,%s,p_body);
     if event is not null then return event;end if;
    end if;
    return tzg_private.%I(%s);
   end$body$,case when f.proname='tzg_message_change' then 'p_action=''edit''' else 'true' end,subject,request,f.proname,args);
  execute format('create function public.%I(%s) returns jsonb language plpgsql security definer set search_path='''' as %L',f.proname,f.params,source);
  execute format('revoke all on function public.%I(%s) from public,anon,authenticated',f.proname,f.identity_args);
  execute format('grant execute on function public.%I(%s) to %s',f.proname,f.identity_args,
   case when f.proname='tzg_guest_chat_send' then 'anon,authenticated' else 'authenticated' end);
 end loop;
 if total<>5 then raise exception 'Unexpected chat RPC set';end if;
end $install$;

-- The economy grants 5 RC per visit, and mineral sales at catalog rates.
-- Only check ordinary snapshots. Server-issued grants have their own RPCs.
alter function tzg_private.achievement_player_save(uuid,bigint,uuid,jsonb) rename to sg_original_save;
revoke all on function tzg_private.sg_original_save(uuid,bigint,uuid,jsonb) from public,anon,authenticated;
create function tzg_private.achievement_player_save(p_account uuid,p_expected_revision bigint,p_mutation uuid,p_state jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=tzg_private.require_player();subject text:='u:'||who::text;
 oldrow tzg_private.player_saves; sale_fp numeric; sale_rc numeric; extra numeric; s tzg_private.sg_state;
begin
 if who is distinct from p_account or p_mutation is null then raise insufficient_privilege;end if;
 insert into tzg_private.player_saves(user_id) values(who) on conflict do nothing;
 select * into strict oldrow from tzg_private.player_saves where user_id=who for update;
 if oldrow.revision=p_expected_revision and oldrow.last_mutation is distinct from p_mutation then
  if exists(select from tzg_private.sg_events where principal=subject and request_id=p_mutation) then
   return tzg_private.sg_warn(subject,p_mutation,'state');
  end if;
  if jsonb_typeof(p_state) is distinct from 'object' or not(p_state ?& array['fp','rc','inventory']) or
   p_state-array['fp','rc','inventory']<>'{}'::jsonb or jsonb_typeof(p_state->'inventory')<>'array'
   or jsonb_typeof(p_state->'fp')<>'number' or jsonb_typeof(p_state->'rc')<>'number'
   or (p_state->>'fp')!~'^[0-9]{1,13}$' or (p_state->>'rc')!~'^[0-9]{1,13}$'
   then return tzg_private.sg_warn(subject,p_mutation,'state');end if;
  with changes as (
   select item->>'type' kind,sum(delta) qty from (
    select value item,(value->>'qty')::numeric delta from jsonb_array_elements(oldrow.inventory)
    union all select value,-(value->>'qty')::numeric from jsonb_array_elements(p_state->'inventory')
   ) items group by 1
  ), prices as (select value price from tzg_private.achievement_rules,jsonb_array_elements(data) where key='resources')
  select coalesce(sum(qty*(price->>'fp')::numeric),0),coalesce(sum(qty*coalesce((price->>'rc')::numeric,2)),0)
  into sale_fp,sale_rc from changes join prices on price->>'id'=kind where qty>0;
  extra:=greatest(0,(p_state->>'rc')::numeric-oldrow.rc-sale_rc);
  insert into tzg_private.sg_state(principal) values(subject) on conflict do nothing;
  select * into s from tzg_private.sg_state where principal=subject for update;
  if s.visit_start is null or s.visit_start<now()-interval '1 minute' then s.visit_start:=now();s.visit_rc:=0;end if;
  if (p_state->>'fp')::numeric-oldrow.fp>sale_fp or extra+s.visit_rc>100 then
   return tzg_private.sg_warn(subject,p_mutation,'currency');
  end if;
  update tzg_private.sg_state set visit_start=s.visit_start,visit_rc=s.visit_rc+extra where principal=subject;
 end if;
 return tzg_private.sg_original_save(p_account,p_expected_revision,p_mutation,p_state);
end$$;
revoke all on function tzg_private.sg_warn(text,uuid,text),tzg_private.sg_text(text,uuid,text),
 tzg_private.require_player(),tzg_private.achievement_player_save(uuid,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function tzg_private.achievement_player_save(uuid,bigint,uuid,jsonb) to authenticated;
-- Rebind even if the previous SQL wrapper used an early-bound function reference.
create or replace function public.tzg_player_save(p_account uuid,p_expected_revision bigint,p_mutation uuid,p_state jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select tzg_private.achievement_player_save(p_account,p_expected_revision,p_mutation,p_state)
$$;
-- Reuse the authenticated game telemetry and its existing physics checks.
-- Preserve normal rejection semantics and paused-sample recovery.
alter function tzg_private.achievement_observe(uuid,bigint,jsonb,jsonb) rename to sg_original_observe;
revoke all on function tzg_private.sg_original_observe(uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
create function tzg_private.achievement_observe(p_run uuid,p_seq bigint,p_sample jsonb,p_action jsonb default '{"type":"sample"}')
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 return tzg_private.sg_original_observe(p_run,p_seq,p_sample,p_action);
exception when invalid_parameter_value then
 if sqlerrm in ('Surface movement exceeded its validated speed budget','Space movement exceeded its validated speed budget',
  'Surface teleportation cannot earn achievements','System changes require a confirmed warp') then
  if p_sample->>'mode'='manual' then
   raise log 'Singularity rejected player % run % step %: %',auth.uid(),p_run,p_seq,sqlerrm;
  end if;
 elsif sqlerrm='Achievement counters cannot be submitted' and
   (p_sample ?| array['fp','rc','counters','achievements'] or p_action ?| array['fp','rc','counters','achievements'])
   and p_run is not null and p_seq is not null then
  return tzg_private.sg_warn('u:'||tzg_private.require_player()::text,md5(p_run::text||':'||p_seq::text)::uuid,'state');
 end if;
 raise;
end$$;
revoke all on function tzg_private.achievement_observe(uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function tzg_private.achievement_observe(uuid,bigint,jsonb,jsonb) to authenticated;

commit;
