begin;

create table tzg_private.inbox_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  fp integer not null default 0 check (fp between 0 and 1000000000),
  rc integer not null default 0 check (rc between 0 and 1000000000),
  send_at timestamptz not null,
  audience uuid[] check (audience is null or cardinality(audience) between 1 and 500),
  account_cutoff timestamptz,
  include_future_accounts boolean not null default false,
  removed_at timestamptz
);

create table tzg_private.inbox_reads (
  announcement_id uuid not null references tzg_private.inbox_announcements,
  user_id uuid not null references auth.users on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, announcement_id)
);
create table tzg_private.inbox_expired (
  announcement_id uuid not null references tzg_private.inbox_announcements,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, announcement_id)
);
create table tzg_private.inbox_claims (
  announcement_id uuid not null references tzg_private.inbox_announcements,
  user_id uuid not null,
  claimed_at timestamptz not null default now(),
  mutation uuid not null,
  fp integer not null,
  rc integer not null,
  revision bigint not null,
  primary key (user_id, announcement_id)
);
create index inbox_reads_announcement on tzg_private.inbox_reads (announcement_id);
create index inbox_reads_expiry on tzg_private.inbox_reads (read_at);
create index inbox_expired_announcement on tzg_private.inbox_expired (announcement_id);
create index inbox_claims_announcement on tzg_private.inbox_claims (announcement_id);
create index inbox_claims_expiry on tzg_private.inbox_claims (claimed_at);

alter table tzg_private.inbox_announcements enable row level security;
alter table tzg_private.inbox_reads enable row level security;
alter table tzg_private.inbox_expired enable row level security;
alter table tzg_private.inbox_claims enable row level security;
revoke all on tzg_private.inbox_announcements, tzg_private.inbox_reads,
  tzg_private.inbox_expired, tzg_private.inbox_claims from public, anon, authenticated;

create function tzg_private.inbox_visible(p_user uuid)
returns table (id uuid, title text, description text, fp integer, rc integer,
  received_at timestamptz, read_at timestamptz, claimed_at timestamptz)
language sql stable set search_path = '' as $$
  select a.id, a.title, a.description, a.fp, a.rc, greatest(a.send_at, u.created_at),
    r.read_at, c.claimed_at
  from tzg_private.inbox_announcements a
  join auth.users u on u.id = p_user
  left join tzg_private.inbox_reads r on r.user_id = u.id and r.announcement_id = a.id
  left join tzg_private.inbox_claims c on c.user_id = u.id and c.announcement_id = a.id
  where not coalesce(u.is_anonymous, false) and a.removed_at is null and a.send_at <= now()
    and (a.include_future_accounts or u.created_at <= coalesce(a.account_cutoff, a.send_at))
    and (a.audience is null or u.id = any(a.audience))
    and not exists (select 1 from tzg_private.inbox_expired e
      where e.user_id = u.id and e.announcement_id = a.id)
    and (c.claimed_at is null or c.claimed_at > now() - interval '7 days')
    and (a.fp > 0 or a.rc > 0 or r.read_at is null or r.read_at > now() - interval '7 days');
$$;

create function public.tzg_inbox_list() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := tzg_private.require_player_identity();
begin
  return coalesce((select jsonb_agg(to_jsonb(m) order by received_at desc, id)
    from tzg_private.inbox_visible(caller) m), '[]'::jsonb);
end;
$$;

create function public.tzg_inbox_read(p_id uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := tzg_private.require_player_identity();
  opened_at timestamptz;
begin
  perform 1 from tzg_private.inbox_announcements where id = p_id for share;
  select read_at into opened_at from tzg_private.inbox_visible(caller) where id = p_id;
  if not found then raise invalid_parameter_value using message = 'Announcement is unavailable.'; end if;
  if opened_at is not null then return opened_at; end if;
  insert into tzg_private.inbox_reads as r (announcement_id, user_id) values (p_id, caller)
    on conflict (user_id, announcement_id) do update set read_at = r.read_at
    returning read_at into opened_at;
  return opened_at;
end;
$$;

create function public.tzg_inbox_claim(p_kind text, p_expected_revision bigint, p_mutation uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := tzg_private.require_player();
  announcement uuid := p_kind::uuid;
  reward record;
  receipt tzg_private.inbox_claims;
  save_row tzg_private.player_saves;
  answer jsonb;
begin
  if p_mutation is null or p_expected_revision is null or p_expected_revision < 0 then
    raise invalid_parameter_value using message = 'Missing reward receipt or revision.';
  end if;
  perform 1 from tzg_private.inbox_announcements where id = announcement for share;
  select * into save_row from tzg_private.player_saves where user_id = caller for update;
  if not found then raise invalid_parameter_value using message = 'Load your account before claiming rewards.'; end if;

  select * into receipt from tzg_private.inbox_claims
    where user_id = caller and announcement_id = announcement;
  if found then
    if receipt.mutation = p_mutation then
      if receipt.revision <> save_row.revision then
        raise sqlstate '40001' using message = 'CLOUD_CONFLICT';
      end if;
      return jsonb_build_object('revision', save_row.revision, 'claimed_at', receipt.claimed_at,
        'state', jsonb_build_object('fp', save_row.fp, 'rc', save_row.rc, 'inventory', save_row.inventory));
    end if;
    raise invalid_parameter_value using message = 'Rewards already claimed.';
  end if;

  select fp, rc into reward from tzg_private.inbox_visible(caller) where id = announcement;
  if not found or reward.fp + reward.rc = 0 then
    raise invalid_parameter_value using message = 'This reward is unavailable.';
  end if;
  if save_row.revision <> p_expected_revision then
    raise sqlstate '40001' using message = 'CLOUD_CONFLICT';
  end if;
  if save_row.fp + reward.fp > 1000000000000 or save_row.rc + reward.rc > 1000000000000 then
    raise invalid_parameter_value using message = 'Claiming would exceed the currency limit.';
  end if;

  update tzg_private.player_saves
    set fp = fp + reward.fp, rc = rc + reward.rc, revision = revision + 1,
      last_mutation = null, updated_at = now()
    where user_id = caller returning * into save_row;
  answer := jsonb_build_object('revision', save_row.revision, 'claimed_at', now(),
    'state', jsonb_build_object('fp', save_row.fp, 'rc', save_row.rc, 'inventory', save_row.inventory));
  insert into tzg_private.inbox_reads (announcement_id, user_id) values (announcement, caller)
    on conflict do nothing;
  insert into tzg_private.inbox_claims (announcement_id, user_id, mutation, fp, rc, revision)
    values (announcement, caller, p_mutation, reward.fp, reward.rc, save_row.revision);
  return answer;
end;
$$;

create function tzg_private.inbox_cleanup() returns void
language sql set search_path = '' as $$
  with expired as (
    delete from tzg_private.inbox_reads r using tzg_private.inbox_announcements a
    where a.id = r.announcement_id and (
      (a.fp = 0 and a.rc = 0 and r.read_at <= now() - interval '7 days')
      or exists (select 1 from tzg_private.inbox_claims c where c.user_id = r.user_id
        and c.announcement_id = a.id and c.claimed_at <= now() - interval '7 days')
    )
    returning r.user_id, r.announcement_id
  )
  insert into tzg_private.inbox_expired (user_id, announcement_id)
    select user_id, announcement_id from expired on conflict do nothing;
$$;

create function public.tzg_debug_inbox(p_action text, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  announcement uuid;
  existing tzg_private.inbox_announcements;
  recipients uuid[];
  delivery timestamptz;
  reward_fp integer;
  reward_rc integer;
  page_offset integer;
begin
  perform public.tzg_debug_authorize(case when p_action = 'list' then null else 'inbox ' || p_action end);

  if p_action = 'list' then
    page_offset := greatest(0, coalesce((p_data->>'offset')::integer, 0));
    return coalesce((select jsonb_agg(to_jsonb(a) || jsonb_build_object(
      'reads', (select count(*) from tzg_private.inbox_reads r where r.announcement_id = a.id)
        + (select count(*) from tzg_private.inbox_expired e where e.announcement_id = a.id),
      'claims', (select count(*) from tzg_private.inbox_claims c where c.announcement_id = a.id)
      ) order by a.send_at desc, a.id)
      from (select * from tzg_private.inbox_announcements order by send_at desc, id limit 25 offset page_offset) a), '[]'::jsonb);
  end if;

  announcement := (p_data->>'id')::uuid;
  if p_action = 'remove' then
    if announcement is null then raise invalid_parameter_value using message = 'Announcement ID is required.'; end if;
    perform pg_advisory_xact_lock(hashtextextended(announcement::text, 127));
    update tzg_private.inbox_announcements set removed_at = now() where id = announcement and removed_at is null;
    return jsonb_build_object('id', announcement);
  end if;

  if p_action is distinct from 'save' or announcement is null then
    raise invalid_parameter_value using message = 'Invalid announcement action.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(announcement::text, 127));
  select * into existing from tzg_private.inbox_announcements where id = announcement for update;
  if existing.removed_at is not null then
    raise invalid_parameter_value using message = 'The announcement was removed.';
  end if;
  if existing.send_at <= now() then
    -- Delivered rewards retain their original terms and audience.
    update tzg_private.inbox_announcements set title = p_data->>'title',
      description = p_data->>'description' where id = announcement;
    return jsonb_build_object('id', announcement);
  end if;

  if p_data->>'scope' = 'specific' then
    if jsonb_typeof(p_data->'audience') is distinct from 'array' then
      raise invalid_parameter_value using message = 'Provide 1–500 valid account UUIDs.';
    end if;
    if jsonb_array_length(p_data->'audience') not between 1 and 500 then
      raise invalid_parameter_value using message = 'Provide 1–500 valid account UUIDs.';
    end if;
    select array_agg(distinct id order by id) into recipients
      from (select value::uuid as id from jsonb_array_elements_text(p_data->'audience')) targets;
    if exists (
      select 1 from unnest(recipients) id where not exists (
        select 1 from auth.users u where u.id = id and not coalesce(u.is_anonymous, false)
      )
    ) then raise invalid_parameter_value using message = 'Provide 1–500 valid account UUIDs.'; end if;
  elsif p_data->>'scope' is distinct from 'all' then
    raise invalid_parameter_value using message = 'Choose an audience.';
  end if;

  delivery := coalesce((p_data->>'send_at')::timestamptz, now());
  reward_fp := coalesce((p_data->>'fp')::integer, 0);
  reward_rc := coalesce((p_data->>'rc')::integer, 0);
  if existing.id is not null then
    update tzg_private.inbox_announcements set title = p_data->>'title',
      description = p_data->>'description', send_at = greatest(delivery, now()), audience = recipients,
      fp = reward_fp, rc = reward_rc where id = announcement;
  else
    insert into tzg_private.inbox_announcements (id, title, description, send_at, audience, fp, rc)
      values (announcement, p_data->>'title', p_data->>'description', greatest(delivery, now()),
        recipients, reward_fp, reward_rc);
  end if;
  return jsonb_build_object('id', announcement);
end;
$$;

revoke all on function tzg_private.inbox_visible(uuid), tzg_private.inbox_cleanup()
  from public, anon, authenticated;
revoke all on function public.tzg_inbox_list(), public.tzg_inbox_read(uuid),
  public.tzg_inbox_claim(text, bigint, uuid), public.tzg_debug_inbox(text, jsonb)
  from public, anon, authenticated;
grant execute on function public.tzg_inbox_list(), public.tzg_inbox_read(uuid),
  public.tzg_inbox_claim(text, bigint, uuid), public.tzg_debug_inbox(text, jsonb) to authenticated;

select cron.schedule('tzg-announcement-inbox-cleanup', '23 * * * *',
  'select tzg_private.inbox_cleanup();');

insert into tzg_private.inbox_announcements
  (id, title, description, fp, rc, send_at, include_future_accounts)
values
  ('20261206-0000-4000-8000-000000000001', 'Welcome to The Zero Gravity',
   E'Welcome to The Zero Gravity Web Edition!\n\nBegin your journey through the universe, explore distant planets, discover new worlds, and enjoy your adventure.\n\nHere are some free rewards to help you get started!',
   1000, 250, '2026-12-06 00:00:00+06:30', true),
  ('20261206-0000-4000-8000-000000000002', 'Thanks for Making an Account!!',
   E'Thank you for creating an account in The Zero Gravity Web Edition!\n\nYou can now save your progress, unlock achievements, add friends, and enjoy account-exclusive features.\n\nEnjoy these special rewards as a thank-you gift!',
   1500, 500, '2026-12-06 00:00:00+06:30', true),
  ('20261206-0000-4000-8000-000000000003', 'Developer''s Birthday Special',
   E'To celebrate my birthday, I''m giving away special rewards to everyone!\n\nThank you for supporting The Zero Gravity Web Edition and being part of our community.\n\nEnjoy your gifts and happy exploring!',
   18000, 1800, '2026-12-06 00:00:00+06:30', false);

update tzg_private.inbox_announcements set account_cutoff = '2026-12-06 23:59:59.999999+06:30'
  where id = '20261206-0000-4000-8000-000000000003';

notify pgrst, 'reload schema';
commit;
