-- Direct messages (Core #7): a private conversation between two members of
-- a club.
--
-- A DM is a channel: private, with no name, and with exactly the two people
-- in it. Everything a channel already has then holds for a DM without a
-- second copy of it: only its members can read it or receive its events,
-- messages send and page the same way, and read state and unread counts
-- work per person. A DM belongs to one club, so two people who share two
-- clubs have a conversation in each.

alter table public.channels
  add column is_dm boolean not null default false,
  -- The two profile ids, smaller first, so a pair has one DM per club
  -- whoever starts it.
  add column dm_pair text,
  -- When the newest message was sent: DMs list the most recent first.
  add column last_message_at timestamptz(3),
  alter column name drop not null;

alter table public.channels
  add constraint channels_dm_shape check (
    (is_dm and is_private and name is null and dm_pair is not null)
    or (not is_dm and name is not null and dm_pair is null)
  ),
  add constraint channels_dm_unique unique (club_id, dm_pair);

update public.channels c
set last_message_at = (
  select max(m.created_at) from public.messages m where m.channel_id = c.id
);

create function private.touch_channel()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.channels c
  set last_message_at = new.created_at
  where c.id = new.channel_id
    and (c.last_message_at is null or c.last_message_at < new.created_at);
  return null;
end;
$$;

create trigger messages_touch_channel
  after insert on public.messages
  for each row execute function private.touch_channel();

-- Opens the DM between the caller and someone else in the club, making it
-- if this is the first time. Both people have to be in the club now, so
-- leaving a club ends its DMs and coming back restores them.
create function public.open_dm(club uuid, other uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
  pair text;
  dm uuid;
  added integer;
begin
  if me is null or not private.is_club_member(club) then
    raise exception 'No such club' using errcode = 'P0002';
  end if;
  if other = me or not exists (
    select 1 from public.club_members m
    where m.club_id = club and m.profile_id = other
  ) then
    raise exception 'They''re not in this club' using errcode = '22023';
  end if;

  pair := least(me::text, other::text) || ':' || greatest(me::text, other::text);

  insert into public.channels (club_id, name, is_private, is_dm, dm_pair, creator_id)
  values (club, null, true, true, pair, me)
  on conflict on constraint channels_dm_unique do nothing
  returning id into dm;
  if dm is null then
    select c.id into dm from public.channels c
    where c.club_id = club and c.dm_pair = pair;
  end if;

  insert into public.channel_members (channel_id, profile_id)
  values (dm, me), (dm, other)
  on conflict do nothing;
  get diagnostics added = row_count;

  -- Only when someone was added: the other person's app then starts
  -- listening to the conversation before the first message is sent.
  if added > 0 then
    perform private.channel_changed(dm);
  end if;
  return dm;
end;
$$;

revoke all on function public.open_dm(uuid, uuid) from public, anon;
grant execute on function public.open_dm(uuid, uuid) to authenticated;

-- A DM can't be renamed, joined, left, added to or deleted: to the channel
-- functions it isn't a channel at all.
create or replace function private.require_channel(channel uuid)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if private.current_profile_id() is null
    or not private.can_see_channel(channel)
    or exists (select 1 from public.channels c where c.id = channel and c.is_dm)
  then
    raise exception 'No such channel' using errcode = 'P0002';
  end if;
  return private.is_channel_member(channel);
end;
$$;
