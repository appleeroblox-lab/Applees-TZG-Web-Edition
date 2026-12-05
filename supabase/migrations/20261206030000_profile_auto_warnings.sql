begin;

create or replace function tzg_private.warn_for_profile_text()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 previous jsonb := '{}';
 current_fields jsonb := to_jsonb(new);
 flagged text[];
begin
 if tg_op = 'UPDATE' then
  previous := to_jsonb(old);
 end if;

 select array_agg(field.label order by field.key) into flagged
 from (values ('username', 'username'), ('display_name', 'display name'), ('bio', 'bio')) as field(key, label)
 where current_fields->>field.key is distinct from previous->>field.key
 and (
  lower(current_fields->>field.key) ~ '(fuck|whore)'
  or regexp_replace(lower(current_fields->>field.key), '[^a-z0-9]', '', 'g') ~ '(mypenisisbig|mydickisbig|nudesplease|sendnudes)'
 );

 if flagged is not null then
  insert into tzg_private.moderation_log(actor,target,action,reason,details,created_at)
  values (
   new.user_id,new.user_id,'warn',
   'Please change inappropriate profile text in: ' || array_to_string(flagged, ', ') || '.',
   jsonb_build_object('source','automatic_profile_moderation','fields',flagged),
   clock_timestamp()
  );
 end if;
 return new;
end;
$$;

revoke all on function tzg_private.warn_for_profile_text() from public,anon,authenticated;

drop trigger if exists profile_text_warning on tzg_private.player_profiles;
create trigger profile_text_warning
 after insert or update of username, display_name, bio on tzg_private.player_profiles
 for each row execute function tzg_private.warn_for_profile_text();

commit;
