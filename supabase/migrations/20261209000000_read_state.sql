-- Unread messages (Core #5). channel_members.last_read_at is where each
-- person has read up to. Counts are worked out from it, never stored, so
-- they can't drift.
--
-- Thread replies don't count toward a channel's unread total until threads
-- are built (stage 4), and your own messages never do.

-- Your unread and mention counts for every channel you're in. It runs as
-- the caller, so row-level security still decides what it can see.
create function public.unread_counts()
returns table (
  channel_id uuid,
  last_read_at timestamptz,
  unread integer,
  mentions integer
)
language sql stable security invoker set search_path = ''
as $$
  select
    cm.channel_id,
    cm.last_read_at,
    count(m.id)::integer,
    (count(m.id) filter (
      where position('<@' || cm.profile_id::text || '>' in m.body) > 0
    ))::integer
  from public.channel_members cm
  left join public.messages m
    on m.channel_id = cm.channel_id
    and m.parent_id is null
    and m.created_at > cm.last_read_at
    and m.author_id <> cm.profile_id
  where cm.profile_id = private.current_profile_id()
  group by cm.channel_id, cm.last_read_at, cm.profile_id;
$$;

-- Marks one of your channels as read up to a moment. It only ever moves
-- forward, and never past now. Members can't update channel_members
-- directly, so this is the one way to change your own read state.
create function public.mark_read(channel uuid, read_at timestamptz)
returns timestamptz
language sql security definer set search_path = ''
as $$
  update public.channel_members
  set last_read_at = greatest(last_read_at, least(read_at, now()))
  where channel_id = channel
    and profile_id = private.current_profile_id()
  returning last_read_at;
$$;

revoke all on function public.unread_counts() from public, anon;
revoke all on function public.mark_read(uuid, timestamptz) from public, anon;
grant execute on function public.unread_counts() to authenticated;
grant execute on function public.mark_read(uuid, timestamptz) to authenticated;

-- Reading on one device clears the count on your others. Each person has a
-- private Realtime topic, 'user:<profile id>', that only they can join.
create function private.topic_user_id(topic text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when topic ~ '^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then substring(topic from 6)::uuid
  end;
$$;

grant execute on function private.topic_user_id(text) to authenticated;

create policy "People receive their own events"
  on realtime.messages for select to authenticated
  using (
    extension = 'broadcast'
    and private.topic_user_id((select realtime.topic())) = private.current_profile_id()
  );

create function private.broadcast_read()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'channelId', new.channel_id,
      'lastReadAt', new.last_read_at
    ),
    'read',
    'user:' || new.profile_id::text,
    true
  );
  return null;
end;
$$;

create trigger channel_members_broadcast_read
  after update of last_read_at on public.channel_members
  for each row
  when (old.last_read_at is distinct from new.last_read_at)
  execute function private.broadcast_read();
