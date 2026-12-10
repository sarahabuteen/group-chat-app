-- What a member may write on a message.
--
-- The first migration granted insert on a list of columns, but the table
-- already carried Supabase's default grant of everything, so the list
-- limited nothing: a member sending a message could also set its time, its
-- edited mark or its link preview. Row-level security still decided which
-- rows, and it allows no updates or deletes at all, but not which columns.
--
-- This takes the default away and leaves the list: who it's from, where,
-- what it says, and its photo. The rest is the database's (id, created_at)
-- or the server's (link_preview).
revoke insert, update, delete, truncate, references, trigger
  on public.messages from authenticated;

grant insert (
  channel_id, parent_id, body, client_id, author_id,
  photo_path, photo_width, photo_height, photo_alt
) on public.messages to authenticated;
