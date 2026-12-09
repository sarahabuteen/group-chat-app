-- Clubs (Core #2): create, join by invite link, leave, edit and delete.
--
-- Members can't write to clubs, club_members, channels or channel_members
-- directly. Each change goes through one of these functions, which checks
-- who's asking, so the rules live in one place.

-- The curated color pairs. Keep in step with starter/tokens.css.
create function private.color_pair(pair text)
returns table (club_color text, accent_color text)
language sql immutable set search_path = ''
as $$
  select v.club_color, v.accent_color
  from (values
    ('towpath', '#1E4A36', '#FFD60A'),
    ('slate', '#24273D', '#FF8A3D'),
    ('oxblood', '#6B1F2A', '#F2B33D'),
    ('petrol', '#0F3D5C', '#F0584F'),
    ('plum', '#3B1F4A', '#7EE0B5'),
    ('midnight', '#1F2A68', '#FF9EC4'),
    ('lagoon', '#0D4A47', '#FFB088'),
    ('cocoa', '#4A2D1E', '#8ED1FF')
  ) as v (name, club_color, accent_color)
  where v.name = pair;
$$;

-- The crests a club can pick. Keep in step with src/components/chat/crest.tsx.
create function private.is_crest(crest text)
returns boolean
language sql immutable set search_path = ''
as $$
  select crest in (
    'run', 'game', 'book', 'film', 'bike', 'ball', 'music', 'food',
    'hike', 'camera', 'art', 'dice'
  );
$$;

-- Hard to guess, easy to paste: 16 characters from 96 random bits.
create function private.new_invite_code()
returns text
language sql volatile set search_path = ''
as $$
  select translate(
    encode(extensions.gen_random_bytes(12), 'base64'), '+/', '-_'
  );
$$;

-- A new club, with its owner in it and one public channel to start in.
create function public.create_club(
  name text,
  description text,
  crest text,
  color_pair text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
  colors record;
  new_club uuid;
  new_channel uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select * into colors from private.color_pair(create_club.color_pair);
  if colors is null or not private.is_crest(create_club.crest) then
    raise exception 'Unknown crest or colors' using errcode = '22023';
  end if;

  insert into public.clubs
    (name, description, crest, color_pair, club_color, accent_color, owner_id, invite_code)
  values (
    btrim(create_club.name), btrim(coalesce(create_club.description, '')),
    create_club.crest, create_club.color_pair,
    colors.club_color, colors.accent_color, me, private.new_invite_code()
  )
  returning id into new_club;

  insert into public.club_members (club_id, profile_id, role)
  values (new_club, me, 'owner');

  insert into public.channels (club_id, name, topic, creator_id)
  values (new_club, 'general', 'Where the club talks.', me)
  returning id into new_channel;

  insert into public.channel_members (channel_id, profile_id)
  values (new_channel, me);

  return new_club;
end;
$$;

-- What an invite link leads to, for the page that asks "Join this club?".
-- Anyone signed in with the code can see this much, and no more.
create function public.club_invite(code text)
returns table (
  id uuid,
  name text,
  description text,
  crest text,
  color_pair text,
  club_color text,
  accent_color text,
  members integer,
  joined boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    c.id, c.name, c.description, c.crest, c.color_pair, c.club_color,
    c.accent_color,
    (select count(*)::integer from public.club_members m where m.club_id = c.id),
    exists (
      select 1 from public.club_members m
      where m.club_id = c.id and m.profile_id = private.current_profile_id()
    )
  from public.clubs c
  where c.invite_code = code and private.current_profile_id() is not null;
$$;

-- Joining adds you to the club and to its public channels, read up to now.
-- Joining twice changes nothing.
create function public.join_club(code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
  club uuid;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  select c.id into club from public.clubs c where c.invite_code = code;
  if club is null then
    raise exception 'No club has this invite' using errcode = 'P0002';
  end if;

  insert into public.club_members (club_id, profile_id)
  values (club, me)
  on conflict do nothing;

  insert into public.channel_members (channel_id, profile_id)
  select ch.id, me from public.channels ch
  where ch.club_id = club and not ch.is_private
  on conflict do nothing;

  return club;
end;
$$;

-- Leaving ends access to everything in the club. The owner can't leave:
-- they delete the club instead.
create function public.leave_club(club uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_profile_id();
begin
  if exists (
    select 1 from public.clubs c where c.id = club and c.owner_id = me
  ) then
    raise exception 'The owner can''t leave their club' using errcode = '42501';
  end if;

  delete from public.channel_members cm
  using public.channels ch
  where cm.channel_id = ch.id and ch.club_id = club and cm.profile_id = me;

  delete from public.club_members m
  where m.club_id = club and m.profile_id = me;
end;
$$;

create function public.update_club(
  club uuid,
  name text,
  description text,
  crest text,
  color_pair text
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  colors record;
begin
  select * into colors from private.color_pair(update_club.color_pair);
  if colors is null or not private.is_crest(update_club.crest) then
    raise exception 'Unknown crest or colors' using errcode = '22023';
  end if;

  update public.clubs c
  set name = btrim(update_club.name),
      description = btrim(coalesce(update_club.description, '')),
      crest = update_club.crest,
      color_pair = update_club.color_pair,
      club_color = colors.club_color,
      accent_color = colors.accent_color
  where c.id = club and c.owner_id = private.current_profile_id();
  if not found then
    raise exception 'Only the owner can edit a club' using errcode = '42501';
  end if;
end;
$$;

-- Deleting a club takes its channels, memberships and messages with it
-- (they cascade).
create function public.delete_club(club uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.clubs c
  where c.id = club and c.owner_id = private.current_profile_id();
  if not found then
    raise exception 'Only the owner can delete a club' using errcode = '42501';
  end if;
end;
$$;

revoke all on function
  public.create_club(text, text, text, text),
  public.club_invite(text),
  public.join_club(text),
  public.leave_club(uuid),
  public.update_club(uuid, text, text, text, text),
  public.delete_club(uuid)
from public, anon;

grant execute on function
  public.create_club(text, text, text, text),
  public.club_invite(text),
  public.join_club(text),
  public.leave_club(uuid),
  public.update_club(uuid, text, text, text, text),
  public.delete_club(uuid)
to authenticated;

-- A club's description has a limit, like its name.
alter table public.clubs
  add constraint clubs_description_length check (char_length(description) <= 200);

-- When a club or who's in it changes, tell the people in it, so their
-- lists update without a reload. It travels on the club's own topic
-- ('club:<id>'), which so far carried presence only. The message says
-- nothing but "look again": what each person then sees is still decided
-- by row-level security.
create policy "Club members hear that their club changed"
  on realtime.messages for select to authenticated
  using (
    extension = 'broadcast'
    and private.is_club_member(private.topic_club_id((select realtime.topic())))
  );

create function private.broadcast_club_changed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  club uuid;
begin
  if tg_table_name = 'clubs' then
    club := coalesce(new.id, old.id);
  else
    club := coalesce(new.club_id, old.club_id);
  end if;
  perform realtime.send('{}'::jsonb, 'changed', 'club:' || club::text, true);
  return null;
end;
$$;

create trigger clubs_broadcast_changed
  after update or delete on public.clubs
  for each row execute function private.broadcast_club_changed();

create trigger club_members_broadcast_changed
  after insert or delete on public.club_members
  for each row execute function private.broadcast_club_changed();
