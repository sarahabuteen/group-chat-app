-- Stage 4: the next meet-up (Core #6).
--
-- A channel's meet-up is the newest one planned in it. Older ones stay as
-- rows but aren't shown. A new one can be planned once the last has
-- started or been canceled, so there's only ever one upcoming.
--
-- A meet-up happens at a place, so it keeps that place's time zone beside
-- the instant it starts. The instant makes the countdown right for
-- everyone; the zone makes "19:00" and "tonight" read the way they do at
-- the meet-up, even for a member who's traveling.

create table public.meetups (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  place text not null check (char_length(place) between 1 and 80),
  -- The club's own measure: a distance, a chapter range, a runtime.
  measure text not null check (char_length(measure) between 1 and 24),
  starts_at timestamptz(3) not null,
  time_zone text not null,
  -- Null once the organizer has left.
  organizer_id uuid references public.profiles (id) on delete set null,
  canceled_reason text check (char_length(canceled_reason) between 1 and 200),
  created_at timestamptz(3) not null default now(),
  -- Lets an RSVP carry its meet-up's channel, as a reaction does.
  unique (id, channel_id)
);
create index meetups_channel_idx on public.meetups (channel_id, created_at desc);

create table public.meetup_rsvps (
  meetup_id uuid not null,
  channel_id uuid not null,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz(3) not null default now(),
  primary key (meetup_id, profile_id),
  foreign key (meetup_id, channel_id)
    references public.meetups (id, channel_id) on delete cascade
);
create index meetup_rsvps_profile_idx on public.meetup_rsvps (profile_id);

alter table public.meetups enable row level security;
alter table public.meetup_rsvps enable row level security;

grant select on public.meetups, public.meetup_rsvps to authenticated;
grant insert (meetup_id, channel_id, profile_id) on public.meetup_rsvps to authenticated;
grant delete on public.meetup_rsvps to authenticated;

-- A private channel's meet-up, and who's going, reach only its members.
create policy "See meet-ups in the channels you can see"
  on public.meetups for select to authenticated
  using (private.can_see_channel(channel_id));

create policy "See who's going in the channels you can see"
  on public.meetup_rsvps for select to authenticated
  using (private.can_see_channel(channel_id));

create policy "Say you're going, as yourself, in a channel you're in"
  on public.meetup_rsvps for insert to authenticated
  with check (
    profile_id = (select private.current_profile_id())
    and private.is_channel_member(channel_id)
  );

create policy "Take back your own RSVP"
  on public.meetup_rsvps for delete to authenticated
  using (profile_id = (select private.current_profile_id()));

-- Who went is settled once a meet-up starts, and nobody's going to one
-- that's canceled. Only a person's own change is refused: an RSVP removed
-- because its meet-up, channel or person was deleted goes with them.
create function private.check_rsvp()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  rsvp public.meetup_rsvps;
begin
  if tg_op = 'INSERT' then rsvp := new; else rsvp := old; end if;
  if pg_trigger_depth() = 1 and exists (
    select 1 from public.meetups m
    where m.id = rsvp.meetup_id
      and (m.starts_at <= now() or m.canceled_reason is not null)
  ) then
    raise exception 'This meet-up is over' using errcode = '23514';
  end if;
  return rsvp;
end;
$$;

create trigger meetup_rsvps_check
  before insert or delete on public.meetup_rsvps
  for each row execute function private.check_rsvp();

-- Raises unless the caller may change the meet-up: its organizer, or the
-- club's owner. Returns its channel.
create function private.require_meetup(meetup uuid)
returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare
  found_channel uuid;
begin
  select m.channel_id into found_channel
  from public.meetups m
  join public.channels c on c.id = m.channel_id
  join public.clubs k on k.id = c.club_id
  where m.id = meetup
    and private.is_channel_member(m.channel_id)
    and private.current_profile_id() in (m.organizer_id, k.owner_id);
  if found_channel is null then
    raise exception 'Not your meet-up' using errcode = '42501';
  end if;
  return found_channel;
end;
$$;

create function private.check_time_zone(time_zone text)
returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = time_zone) then
    raise exception 'Unknown time zone' using errcode = '22023';
  end if;
end;
$$;

-- Plans a channel's next meet-up. Any member can, once there's no upcoming
-- one. The planner is its organizer, and is going.
create function public.plan_meetup(
  channel uuid,
  title text,
  place text,
  measure text,
  starts_at timestamptz,
  time_zone text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
  made uuid;
begin
  if me is null or not private.is_channel_member(channel) then
    raise exception 'No such channel' using errcode = 'P0002';
  end if;
  perform private.check_time_zone(time_zone);
  if starts_at <= now() then
    raise exception 'A meet-up starts in the future' using errcode = '22023';
  end if;

  -- One planner at a time per channel, so two people can't both plan.
  perform 1 from public.channels c where c.id = channel for update;
  if exists (
    select 1 from public.meetups m
    where m.channel_id = channel
      and m.starts_at > now()
      and m.canceled_reason is null
  ) then
    raise exception 'This channel already has a meet-up coming up'
      using errcode = '23505';
  end if;

  insert into public.meetups (channel_id, title, place, measure, starts_at, time_zone, organizer_id)
  values (channel, btrim(title), btrim(place), btrim(measure), starts_at, time_zone, me)
  returning id into made;
  insert into public.meetup_rsvps (meetup_id, channel_id, profile_id)
  values (made, channel, me);

  perform private.channel_changed(channel);
  return made;
end;
$$;

-- Changes an upcoming meet-up's details.
create function public.update_meetup(
  meetup uuid,
  title text,
  place text,
  measure text,
  starts_at timestamptz,
  time_zone text
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  channel uuid := private.require_meetup(meetup);
begin
  perform private.check_time_zone(update_meetup.time_zone);
  if update_meetup.starts_at <= now() then
    raise exception 'A meet-up starts in the future' using errcode = '22023';
  end if;

  update public.meetups m
  set title = btrim(update_meetup.title),
    place = btrim(update_meetup.place),
    measure = btrim(update_meetup.measure),
    starts_at = update_meetup.starts_at,
    time_zone = update_meetup.time_zone
  where m.id = meetup and m.starts_at > now() and m.canceled_reason is null;
  if not found then
    raise exception 'This meet-up is over' using errcode = '23514';
  end if;

  perform private.channel_changed(channel);
end;
$$;

-- Cancels an upcoming meet-up, with a reason everyone will see.
create function public.cancel_meetup(meetup uuid, reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  channel uuid := private.require_meetup(meetup);
begin
  update public.meetups m
  set canceled_reason = btrim(reason)
  where m.id = meetup and m.starts_at > now() and m.canceled_reason is null;
  if not found then
    raise exception 'This meet-up is over' using errcode = '23514';
  end if;

  perform private.channel_changed(channel);
end;
$$;

revoke all on function
  public.plan_meetup(uuid, text, text, text, timestamptz, text),
  public.update_meetup(uuid, text, text, text, timestamptz, text),
  public.cancel_meetup(uuid, text)
  from public, anon;
grant execute on function
  public.plan_meetup(uuid, text, text, text, timestamptz, text),
  public.update_meetup(uuid, text, text, text, timestamptz, text),
  public.cancel_meetup(uuid, text)
  to authenticated;
revoke all on function private.require_meetup(uuid), private.check_time_zone(text)
  from public, anon;

-- Real time: an RSVP goes to the channel's own topic, which only its
-- members can listen to. A meet-up planned, changed or canceled is rarer
-- and reaches further (the club switcher shows each club's next one), so
-- it goes out as a "changed", to whoever can see the channel.
create function private.broadcast_rsvp()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  rsvp public.meetup_rsvps;
begin
  if tg_op = 'INSERT' then rsvp := new; else rsvp := old; end if;
  perform realtime.send(
    jsonb_build_object(
      'meetup_id', rsvp.meetup_id,
      'profile_id', rsvp.profile_id,
      'going', tg_op = 'INSERT'
    ),
    'rsvp',
    'channel:' || rsvp.channel_id::text,
    true
  );
  return null;
end;
$$;

create trigger meetup_rsvps_broadcast
  after insert or delete on public.meetup_rsvps
  for each row execute function private.broadcast_rsvp();
