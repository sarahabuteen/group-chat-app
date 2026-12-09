-- Profiles (Core #1): a display name and an avatar, edited from settings.
--
-- An uploaded avatar lives in a public storage bucket. Avatars are shown to
-- everyone you share a club with and carry nothing private, so a plain URL
-- is enough: no signed links to mint for every face in a member list. (The
-- photos people post in channels are a different matter, and get a private
-- bucket in stage 5.) The app resizes a picture to a small JPEG in the
-- browser before uploading, which also drops whatever the camera recorded
-- about where and when it was taken.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/jpeg'])
on conflict (id) do nothing;

-- Each account writes only inside its own folder: '<user id>/<file>'.
create policy "Upload your own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Needed to list and remove your own old pictures. Showing a picture goes
-- through the bucket's public URL, not through this.
create policy "See your own avatar files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Remove your own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- A profile's avatar is a file in its own account's folder, or nothing
-- (the generated one). Without this, a profile could point anywhere.
create function private.check_avatar_path()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.avatar_path is not null and (
    new.user_id is null
    or new.avatar_path !~ ('^' || new.user_id::text || '/[0-9a-f-]{36}\.jpg$')
  ) then
    raise exception 'Not your avatar' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger profiles_check_avatar_path
  before insert or update of avatar_path on public.profiles
  for each row execute function private.check_avatar_path();

-- A changed name or face shows up for the people in your clubs without a
-- reload: each club's topic gets the same "look again" as other changes.
create function private.broadcast_profile_changed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  club uuid;
begin
  if new.display_name is distinct from old.display_name
    or new.avatar_path is distinct from old.avatar_path
  then
    for club in
      select m.club_id from public.club_members m where m.profile_id = new.id
    loop
      perform realtime.send('{}'::jsonb, 'changed', 'club:' || club::text, true);
    end loop;
    -- And this person's other devices, even if they're in no clubs.
    perform realtime.send('{}'::jsonb, 'changed', 'user:' || new.id::text, true);
  end if;
  return null;
end;
$$;

create trigger profiles_broadcast_changed
  after update on public.profiles
  for each row execute function private.broadcast_profile_changed();
