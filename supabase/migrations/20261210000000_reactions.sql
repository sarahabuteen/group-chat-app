-- Stage 4: emoji reactions (Core #8).
--
-- A reaction is one person's one emoji on one message. It carries its
-- message's channel, so the policies and the broadcast can ask who may see
-- it without looking the message up, and the foreign key insists the two
-- agree.

create table public.reactions (
  message_id uuid not null,
  channel_id uuid not null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- An emoji and nothing else: no letters, digits or punctuation.
  emoji text not null check (
    char_length(emoji) between 1 and 16 and emoji !~ '[\x01-\x7F]'
  ),
  created_at timestamptz(3) not null default now(),
  primary key (message_id, profile_id, emoji),
  foreign key (message_id, channel_id)
    references public.messages (id, channel_id) on delete cascade
);
create index reactions_channel_idx on public.reactions (channel_id);
create index reactions_profile_idx on public.reactions (profile_id);

alter table public.reactions enable row level security;

grant select on public.reactions to authenticated;
grant insert (message_id, channel_id, profile_id, emoji) on public.reactions to authenticated;
grant delete on public.reactions to authenticated;

-- A private channel's reactions reach only its members, like its messages.
create policy "See reactions in the channels you can see"
  on public.reactions for select to authenticated
  using (private.can_see_channel(channel_id));

create policy "React as yourself, in a channel you're in"
  on public.reactions for insert to authenticated
  with check (
    profile_id = (select private.current_profile_id())
    and private.is_channel_member(channel_id)
  );

create policy "Take back your own reactions"
  on public.reactions for delete to authenticated
  using (profile_id = (select private.current_profile_id()));

-- One person can't bury a message in emoji.
create function private.limit_reactions()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (
    select count(*) from public.reactions r
    where r.message_id = new.message_id and r.profile_id = new.profile_id
  ) >= 20 then
    raise exception 'Too many reactions on one message' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger reactions_limit
  before insert on public.reactions
  for each row execute function private.limit_reactions();

-- Real time: a reaction added or taken back goes to the channel's own
-- topic, which only its members can listen to.
create function private.broadcast_reaction()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  reaction public.reactions;
begin
  if tg_op = 'INSERT' then reaction := new; else reaction := old; end if;
  perform realtime.send(
    jsonb_build_object(
      'message_id', reaction.message_id,
      'profile_id', reaction.profile_id,
      'emoji', reaction.emoji,
      'on', tg_op = 'INSERT'
    ),
    'reaction',
    'channel:' || reaction.channel_id::text,
    true
  );
  return null;
end;
$$;

create trigger reactions_broadcast
  after insert or delete on public.reactions
  for each row execute function private.broadcast_reaction();
