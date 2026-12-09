-- Channels (Core #3): create, join, leave, edit, add people and delete.
--
-- As with clubs, members can't write to channels or channel_members
-- directly: each change goes through a function that checks who's asking.
--
-- A private channel doesn't exist for anyone outside it. Every function
-- here answers "no such channel" for one the caller can't see, exactly as
-- it does for an id that was never a channel.

alter table public.channels
  add constraint channels_topic_length check (char_length(topic) <= 250);

-- Tells the people who can see a channel to look again. A public channel's
-- news goes to its club's topic. A private channel's goes only to each of
-- its members, on their own topics ('user:<profile id>'), so nobody else
-- learns that anything happened.
create function private.channel_changed(channel uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ch record;
  member uuid;
begin
  select c.club_id, c.is_private into ch
  from public.channels c where c.id = channel;
  if not found then
    return;
  end if;

  if not ch.is_private then
    perform realtime.send('{}'::jsonb, 'changed', 'club:' || ch.club_id::text, true);
  else
    for member in
      select m.profile_id from public.channel_members m where m.channel_id = channel
    loop
      perform realtime.send('{}'::jsonb, 'changed', 'user:' || member::text, true);
    end loop;
  end if;
end;
$$;

revoke all on function private.channel_changed(uuid) from public, anon, authenticated;

-- Raises unless the caller can see the channel. Returns whether they're in it.
create function private.require_channel(channel uuid)
returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if private.current_profile_id() is null or not private.can_see_channel(channel) then
    raise exception 'No such channel' using errcode = 'P0002';
  end if;
  return private.is_channel_member(channel);
end;
$$;

-- Any member of a club can start a channel in it, and starts out in it.
create function public.create_channel(
  club uuid,
  name text,
  topic text,
  is_private boolean
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
  new_channel uuid;
begin
  if me is null or not private.is_club_member(club) then
    raise exception 'No such club' using errcode = 'P0002';
  end if;

  insert into public.channels (club_id, name, topic, is_private, creator_id)
  values (
    club, create_channel.name, nullif(btrim(create_channel.topic), ''),
    coalesce(create_channel.is_private, false), me
  )
  returning id into new_channel;

  insert into public.channel_members (channel_id, profile_id)
  values (new_channel, me);

  perform private.channel_changed(new_channel);
  return new_channel;
end;
$$;

-- Joining is for public channels. The only way into a private one is to be
-- added by someone in it.
create function public.join_channel(channel uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_channel(channel);
  if exists (select 1 from public.channels c where c.id = channel and c.is_private) then
    -- Already in it (or they couldn't see it): nothing to do.
    return;
  end if;

  insert into public.channel_members (channel_id, profile_id)
  values (channel, private.current_profile_id())
  on conflict do nothing;

  perform private.channel_changed(channel);
end;
$$;

-- A private channel nobody is in can never be seen again, so it goes when
-- its last member does.
create function public.leave_channel(channel uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
begin
  if not private.require_channel(channel) then
    return;
  end if;

  -- Before the row goes, so the person leaving hears it on their other
  -- devices too.
  perform private.channel_changed(channel);

  delete from public.channel_members m
  where m.channel_id = channel and m.profile_id = me;

  delete from public.channels c
  where c.id = channel and c.is_private
    and not exists (
      select 1 from public.channel_members m where m.channel_id = c.id
    );
end;
$$;

create function public.update_channel(channel uuid, name text, topic text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.require_channel(channel) then
    raise exception 'Only its members can edit a channel' using errcode = '42501';
  end if;

  update public.channels c
  set name = update_channel.name,
      topic = nullif(btrim(update_channel.topic), '')
  where c.id = channel;

  perform private.channel_changed(channel);
end;
$$;

-- Anyone in a channel can add someone else from the club.
create function public.add_channel_member(channel uuid, profile uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.require_channel(channel) then
    raise exception 'Only its members can add people to a channel' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.channels c
    join public.club_members m on m.club_id = c.club_id
    where c.id = channel and m.profile_id = profile
  ) then
    raise exception 'They''re not in this club' using errcode = '22023';
  end if;

  insert into public.channel_members (channel_id, profile_id)
  values (channel, profile)
  on conflict do nothing;

  perform private.channel_changed(channel);
end;
$$;

-- The channel's creator can delete it, and so can the club's owner if
-- they're in it.
create function public.delete_channel(channel uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
  is_member boolean := private.require_channel(channel);
begin
  if not exists (
    select 1
    from public.channels c
    join public.clubs club on club.id = c.club_id
    where c.id = channel
      and (c.creator_id = me or (club.owner_id = me and is_member))
  ) then
    raise exception 'Only its creator or the club''s owner can delete a channel'
      using errcode = '42501';
  end if;

  perform private.channel_changed(channel);
  delete from public.channels c where c.id = channel;
end;
$$;

revoke all on function
  public.create_channel(uuid, text, text, boolean),
  public.join_channel(uuid),
  public.leave_channel(uuid),
  public.update_channel(uuid, text, text),
  public.add_channel_member(uuid, uuid),
  public.delete_channel(uuid)
from public, anon;

grant execute on function
  public.create_channel(uuid, text, text, boolean),
  public.join_channel(uuid),
  public.leave_channel(uuid),
  public.update_channel(uuid, text, text),
  public.add_channel_member(uuid, uuid),
  public.delete_channel(uuid)
to authenticated;
