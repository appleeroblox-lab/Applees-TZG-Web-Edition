alter table tzg_private.inbox_announcements
  add column keep_in_inbox boolean not null default false;

update tzg_private.inbox_announcements
set keep_in_inbox = true
where id in ('20261206-0000-4000-8000-000000000001',
             '20261206-0000-4000-8000-000000000002');

create or replace function tzg_private.inbox_visible(p_user uuid)
returns table (id uuid, title text, description text, fp integer, rc integer,
  received_at timestamptz, read_at timestamptz, claimed_at timestamptz)
language sql stable set search_path = '' as $$
  select a.id, a.title, a.description, a.fp, a.rc, greatest(a.send_at, u.created_at),
    coalesce(r.read_at, c.claimed_at), c.claimed_at
  from tzg_private.inbox_announcements a
  join auth.users u on u.id = p_user
  left join tzg_private.inbox_reads r on r.user_id = u.id and r.announcement_id = a.id
  left join tzg_private.inbox_claims c on c.user_id = u.id and c.announcement_id = a.id
  where not coalesce(u.is_anonymous, false) and a.removed_at is null and a.send_at <= now()
    and (a.include_future_accounts or u.created_at <= coalesce(a.account_cutoff, a.send_at))
    and (a.audience is null or u.id = any(a.audience))
    and (a.keep_in_inbox or not exists (select 1 from tzg_private.inbox_expired e
      where e.user_id = u.id and e.announcement_id = a.id))
    and (a.keep_in_inbox or c.claimed_at is null or c.claimed_at > now() - interval '7 days')
    and (a.keep_in_inbox or a.fp > 0 or a.rc > 0 or r.read_at is null or r.read_at > now() - interval '7 days');
$$;

create or replace function tzg_private.inbox_cleanup() returns void
language sql set search_path = '' as $$
  with expired as (
    delete from tzg_private.inbox_reads r using tzg_private.inbox_announcements a
    where a.id = r.announcement_id and not a.keep_in_inbox and (
      (a.fp = 0 and a.rc = 0 and r.read_at <= now() - interval '7 days')
      or exists (select 1 from tzg_private.inbox_claims c where c.user_id = r.user_id
        and c.announcement_id = a.id and c.claimed_at <= now() - interval '7 days')
    )
    returning r.user_id, r.announcement_id
  )
  insert into tzg_private.inbox_expired (user_id, announcement_id)
    select user_id, announcement_id from expired on conflict do nothing;
$$;
