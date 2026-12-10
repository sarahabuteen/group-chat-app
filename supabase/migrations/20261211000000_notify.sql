-- Stage 5: notification controls (design challenge).
--
-- Each person sets each channel they're in to everything, mentions only or
-- muted (channel_members.notify, there since stage 1). The setting decides
-- which of the channel's unread counts raise a badge; the counts themselves
-- stay as they are, so the "new" line in a muted channel is still right.

-- How someone has a channel set, and how far they've read, is theirs alone.
-- Until now the whole row was readable by anyone who could see the channel.
revoke select on public.channel_members from authenticated;
grant select (channel_id, profile_id, joined_at)
  on public.channel_members to authenticated;

-- The counts now come with the setting. It reads the caller's own private
-- columns, so it runs as its owner, and only ever for the caller's rows.
drop function public.unread_counts();

create function public.unread_counts()
returns table (
  channel_id uuid,
  last_read_at timestamptz,
  unread integer,
  mentions integer,
  threads integer,
  notify text
)
language sql stable security definer set search_path = ''
as $$
  with mine as (
    select cm.channel_id, cm.last_read_at, cm.profile_id, cm.notify,
      '<@' || cm.profile_id::text || '>' as mention
    from public.channel_members cm
    where cm.profile_id = private.current_profile_id()
  ),
  channel_counts as (
    select
      mine.channel_id,
      count(m.id)::integer as unread,
      (count(m.id) filter (
        where position(mine.mention in m.body) > 0
      ))::integer as mentions
    from mine
    left join public.messages m
      on m.channel_id = mine.channel_id
      and m.parent_id is null
      and m.created_at > mine.last_read_at
      and m.author_id <> mine.profile_id
    group by mine.channel_id
  ),
  thread_counts as (
    select mine.channel_id, count(*)::integer as threads
    from mine
    join public.messages p
      on p.channel_id = mine.channel_id and p.parent_id is null
    left join public.thread_reads tr
      on tr.parent_id = p.id and tr.profile_id = mine.profile_id
    cross join lateral (
      select
        max(r.created_at) filter (where r.author_id = mine.profile_id) as my_latest,
        max(r.created_at) filter (where r.author_id <> mine.profile_id) as their_latest,
        bool_or(
          r.author_id = mine.profile_id
          or position(mine.mention in r.body) > 0
        ) as involved
      from public.messages r
      where r.parent_id = p.id
    ) replies
    where replies.their_latest > greatest(
        coalesce(tr.last_read_at, '-infinity'),
        coalesce(replies.my_latest, '-infinity')
      )
      and (
        p.author_id = mine.profile_id
        or position(mine.mention in p.body) > 0
        or replies.involved
      )
    group by mine.channel_id
  )
  select
    mine.channel_id,
    mine.last_read_at,
    channel_counts.unread,
    channel_counts.mentions,
    coalesce(thread_counts.threads, 0),
    mine.notify
  from mine
  join channel_counts using (channel_id)
  left join thread_counts using (channel_id);
$$;

revoke all on function public.unread_counts() from public, anon;
grant execute on function public.unread_counts() to authenticated;

-- Sets how much of a channel reaches the caller, and tells their other
-- devices.
create function public.set_channel_notify(channel uuid, level text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
begin
  if level is null or level not in ('all', 'mentions', 'muted') then
    raise exception 'Unknown setting' using errcode = '22023';
  end if;

  update public.channel_members cm
  set notify = level
  where cm.channel_id = channel and cm.profile_id = me;
  if not found then
    raise exception 'No such channel' using errcode = 'P0002';
  end if;

  perform realtime.send(
    jsonb_build_object('channelId', channel, 'notify', level),
    'notify',
    'user:' || me::text,
    true
  );
end;
$$;

revoke all on function public.set_channel_notify(uuid, text) from public, anon;
grant execute on function public.set_channel_notify(uuid, text) to authenticated;
