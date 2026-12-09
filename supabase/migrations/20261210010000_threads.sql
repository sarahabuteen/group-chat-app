-- Stage 4: threads (the threading design challenge).
--
-- Replies have always been stored (messages.parent_id). What's new is
-- where each person has read up to in each thread, so a reply can be
-- unread for the people in the thread and nobody else.

create table public.thread_reads (
  parent_id uuid not null references public.messages (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz(3) not null,
  primary key (parent_id, profile_id)
);
create index thread_reads_profile_idx on public.thread_reads (profile_id);

alter table public.thread_reads enable row level security;
grant select on public.thread_reads to authenticated;

-- Written only through mark_thread_read, below.
create policy "See your own thread read state"
  on public.thread_reads for select to authenticated
  using (profile_id = (select private.current_profile_id()));

-- Marks a thread as read up to a moment. Like mark_read: only forward,
-- never past now, and only in a channel you can see.
create function public.mark_thread_read(parent uuid, read_at timestamptz)
returns timestamptz
language sql security definer set search_path = ''
as $$
  insert into public.thread_reads (parent_id, profile_id, last_read_at)
  select m.id, private.current_profile_id(), least(read_at, now())
  from public.messages m
  where m.id = parent
    and m.parent_id is null
    and private.can_see_channel(m.channel_id)
  on conflict (parent_id, profile_id) do update
    set last_read_at = greatest(
      public.thread_reads.last_read_at,
      excluded.last_read_at
    )
  returning last_read_at;
$$;

revoke all on function public.mark_thread_read(uuid, timestamptz) from public, anon;
grant execute on function public.mark_thread_read(uuid, timestamptz) to authenticated;

-- Your counts for every channel you're in, now with how many of its
-- threads have replies you haven't read.
--
-- You're in a thread if you wrote the message it hangs from, replied, or
-- were mentioned in it. You've read it up to where you marked it, or your
-- own latest reply, whichever is later. Replies still don't count toward
-- the channel's own unread total.
drop function public.unread_counts();

create function public.unread_counts()
returns table (
  channel_id uuid,
  last_read_at timestamptz,
  unread integer,
  mentions integer,
  threads integer
)
language sql stable security invoker set search_path = ''
as $$
  with mine as (
    select cm.channel_id, cm.last_read_at, cm.profile_id,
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
    coalesce(thread_counts.threads, 0)
  from mine
  join channel_counts using (channel_id)
  left join thread_counts using (channel_id);
$$;

revoke all on function public.unread_counts() from public, anon;
grant execute on function public.unread_counts() to authenticated;

-- Reading a thread on one device clears it on your others.
create function private.broadcast_thread_read()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'parentId', new.parent_id,
      'lastReadAt', new.last_read_at
    ),
    'thread-read',
    'user:' || new.profile_id::text,
    true
  );
  return null;
end;
$$;

create trigger thread_reads_broadcast
  after insert or update on public.thread_reads
  for each row execute function private.broadcast_thread_read();
