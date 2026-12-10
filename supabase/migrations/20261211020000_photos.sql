-- Stage 5: photos (Core #11).
--
-- A message can carry one photo. The file lives in a private storage
-- bucket, under its channel's folder, and is read through short-lived
-- signed URLs; the message keeps its path, its size (so the space is held
-- before it loads) and the sender's description of it.

alter table public.messages
  add column photo_path text,
  add column photo_width integer,
  add column photo_height integer,
  add column photo_alt text check (char_length(photo_alt) <= 300),
  add constraint messages_photo_check check (
    (photo_path is null and photo_width is null and photo_height is null
      and photo_alt is null)
    or (photo_path is not null
      and photo_width between 1 and 10000
      and photo_height between 1 and 10000)
  );

-- A photo can be the whole message.
alter table public.messages drop constraint messages_body_check;
alter table public.messages add constraint messages_body_check check (
  char_length(body) <= 4000
  and (char_length(body) >= 1 or photo_path is not null)
);

grant insert (photo_path, photo_width, photo_height, photo_alt)
  on public.messages to authenticated;

-- Private, 10 MB a file, images only. The browser resizes a photo to
-- 2048px before uploading, so the limit is for what can't be resized.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'photos', 'photos', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Whether a file's name is '<channel id>/<user id>/<file>'. Checked before
-- anything is cast, so an odd name is refused rather than raising.
create function private.photo_channel(name text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-zA-Z._-]{1,80}$'
    then split_part(name, '/', 1)::uuid
  end;
$$;

-- Upload into a channel you're in, inside your own folder there.
create policy "Add photos to a channel you're in"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and split_part(name, '/', 2) = (select auth.uid())::text
    and private.is_channel_member(private.photo_channel(name))
  );

-- A photo is as private as its channel: this is what a signed URL is
-- checked against when it's made.
create policy "See photos in the channels you can see"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'photos'
    and private.can_see_channel(private.photo_channel(name))
  );

-- For a photo that was attached and then taken off before sending.
create policy "Remove your own photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos'
    and split_part(name, '/', 2) = (select auth.uid())::text
  );

-- A message's photo is a file its sender uploaded to that channel. Without
-- this, a message could point at a photo from a private channel.
create function private.check_photo_path()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.photo_path is not null and (
    private.photo_channel(new.photo_path) is distinct from new.channel_id
    or split_part(new.photo_path, '/', 2) is distinct from (
      select p.user_id::text from public.profiles p where p.id = new.author_id
    )
  ) then
    raise exception 'Not your photo' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger messages_check_photo
  before insert on public.messages
  for each row execute function private.check_photo_path();

grant execute on function private.photo_channel(text) to authenticated;
revoke all on function private.check_photo_path() from public, anon, authenticated;
