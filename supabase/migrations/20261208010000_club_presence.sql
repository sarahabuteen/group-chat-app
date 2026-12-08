-- Presence belongs to the club, not to a channel: who's around is the same
-- wherever you look, and one topic per club keeps presence messages few
-- (the free tier allows 20 a second).
--
-- Each club has a private Realtime topic, 'club:<id>', for presence only.
-- Nothing about a private channel travels on it.

create function private.topic_club_id(topic text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when topic ~ '^club:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then substring(topic from 6)::uuid
  end;
$$;

grant execute on function private.topic_club_id(text) to authenticated;

create policy "Club members see who's around"
  on realtime.messages for select to authenticated
  using (
    extension = 'presence'
    and private.is_club_member(private.topic_club_id((select realtime.topic())))
  );

create policy "Club members show they're around"
  on realtime.messages for insert to authenticated
  with check (
    extension = 'presence'
    and private.is_club_member(private.topic_club_id((select realtime.topic())))
  );
