-- Club themes: any two colors, not only the curated pairs.
--
-- A club's colors were always stored with it (club_color, accent_color);
-- until now they could only be one of the eight pairs. A club can now have
-- color_pair = 'custom' with colors of its owner's choosing. The app checks
-- contrast before saving and again every time it shows a custom pair
-- (src/lib/chat/theme.ts), so the database only has to keep the values
-- well-formed.
alter table public.clubs
  add constraint clubs_colors_check check (
    club_color ~ '^#[0-9a-fA-F]{6}$' and accent_color ~ '^#[0-9a-fA-F]{6}$'
  );

-- Sets a club's colors: a curated pair by name, or 'custom' with the two
-- colors. Only the owner can.
create function public.set_club_colors(
  club uuid,
  color_pair text,
  club_color text default null,
  accent_color text default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  main text;
  accent text;
begin
  if set_club_colors.color_pair = 'custom' then
    main := lower(set_club_colors.club_color);
    accent := lower(set_club_colors.accent_color);
    if main is null or accent is null
      or main !~ '^#[0-9a-f]{6}$' or accent !~ '^#[0-9a-f]{6}$' then
      raise exception 'Colors must be six-digit hex' using errcode = '22023';
    end if;
  else
    select p.club_color, p.accent_color into main, accent
    from private.color_pair(set_club_colors.color_pair) p;
    if main is null then
      raise exception 'Unknown colors' using errcode = '22023';
    end if;
  end if;

  update public.clubs c
  set color_pair = set_club_colors.color_pair,
      club_color = main,
      accent_color = accent
  where c.id = club and c.owner_id = private.current_profile_id();
  if not found then
    raise exception 'Only the owner can edit a club' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.set_club_colors(uuid, text, text, text)
  from public, anon;
grant execute on function public.set_club_colors(uuid, text, text, text)
  to authenticated;

-- Editing a club's details leaves custom colors as they are.
create or replace function public.update_club(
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
  custom boolean := update_club.color_pair = 'custom';
begin
  select * into colors from private.color_pair(update_club.color_pair);
  if (colors is null and not custom) or not private.is_crest(update_club.crest) then
    raise exception 'Unknown crest or colors' using errcode = '22023';
  end if;

  update public.clubs c
  set name = btrim(update_club.name),
      description = btrim(coalesce(update_club.description, '')),
      crest = update_club.crest,
      color_pair = case when custom then c.color_pair else update_club.color_pair end,
      club_color = case when custom then c.club_color else colors.club_color end,
      accent_color = case when custom then c.accent_color else colors.accent_color end
  where c.id = club and c.owner_id = private.current_profile_id();
  if not found then
    raise exception 'Only the owner can edit a club' using errcode = '42501';
  end if;
end;
$$;
