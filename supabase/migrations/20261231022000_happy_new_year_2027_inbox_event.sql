-- Optional server-enforced expiration; existing announcements remain unchanged.
alter table tzg_private.inbox_announcements add column if not exists expires_at timestamptz;

CREATE OR REPLACE FUNCTION tzg_private.inbox_visible(p_user uuid)
 RETURNS TABLE(id uuid, title text, description text, fp integer, rc integer, received_at timestamp with time zone, read_at timestamp with time zone, claimed_at timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select a.id, a.title, a.description, a.fp, a.rc, greatest(a.send_at, u.created_at),
    coalesce(r.read_at, c.claimed_at), c.claimed_at
  from tzg_private.inbox_announcements a
  join auth.users u on u.id = p_user
  left join tzg_private.inbox_reads r on r.user_id = u.id and r.announcement_id = a.id
  left join tzg_private.inbox_claims c on c.user_id = u.id and c.announcement_id = a.id
  where not coalesce(u.is_anonymous, false) and a.removed_at is null and a.send_at <= now()
    and (a.expires_at is null or now() < a.expires_at)
    and (a.include_future_accounts or u.created_at <= coalesce(a.account_cutoff, a.send_at))
    and (a.audience is null or u.id = any(a.audience))
    and (a.keep_in_inbox or not exists (select 1 from tzg_private.inbox_expired e
      where e.user_id = u.id and e.announcement_id = a.id))
    and (a.keep_in_inbox or c.claimed_at is null or c.claimed_at > now() - interval '7 days')
    and (a.keep_in_inbox or a.fp > 0 or a.rc > 0 or r.read_at is null or r.read_at > now() - interval '7 days');
$function$;

-- Public event, all registered accounts (including signups during the event).
-- End is exclusive: 2027-01-03 00:00 UTC.
insert into tzg_private.inbox_announcements
 (id, title, description, fp, rc, send_at, account_cutoff, include_future_accounts, expires_at, keep_in_inbox)
values (
 md5('tzg-happy-new-year-2027')::uuid,
 'Happy New Year 2027!',
 'Happy New Year from Applee Studios! Thank you for exploring The Zero Gravity. Claim your New Year gift of 5,000 FP and 500 RC in the Announcement Inbox before January 3, 2027, 00:00 UTC. Wishing you an amazing 2027!',
 5000, 500, '2026-12-30 00:00:00+00', '2027-01-03 00:00:00+00', false, '2027-01-03 00:00:00+00', false
)
on conflict (id) do nothing;

-- Verify the intended configuration, including no direct grants.
do $verify$
begin
 if not exists (
  select 1 from tzg_private.inbox_announcements
  where id = md5('tzg-happy-new-year-2027')::uuid and fp = 5000 and rc = 500
    and audience is null and removed_at is null
    and send_at = '2026-12-30 00:00:00+00'::timestamptz
    and account_cutoff = '2027-01-03 00:00:00+00'::timestamptz
    and expires_at = '2027-01-03 00:00:00+00'::timestamptz
    and not include_future_accounts
 ) then raise exception 'New Year event configuration mismatch'; end if;
end;
$verify$;
