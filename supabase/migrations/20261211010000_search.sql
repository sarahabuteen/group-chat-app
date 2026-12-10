-- Stage 5: search (Core #10).
--
-- Full-text search over a club's messages. The function runs as the caller,
-- so row-level security decides what it can find: a private channel's
-- messages, and a DM's, are found only by their members.
--
-- Mentions are stored as tokens (<@id>, <#id>). They're taken out before
-- indexing, or a search would match the ids inside them. A person's name
-- still finds the messages that mention them, through the second half of
-- the function. Channel names aren't searched for, so a private channel's
-- name can't be found through a mention of it.

create index messages_search_idx on public.messages using gin (
  to_tsvector('simple', regexp_replace(body, '<[@#][^>]*>', ' ', 'g'))
);

-- The newest messages in a club that contain every word of the query.
-- Words match from their start, so results arrive as someone types.
create function public.search_messages(club uuid, query text)
returns setof public.messages
language sql stable security invoker set search_path = ''
as $$
  with q as (
    select
      nullif(
        array_to_string(
          array(
            select w || ':*'
            from unnest(
              regexp_split_to_array(lower(left(query, 100)), '[^[:alnum:]]+')
            ) with ordinality as t (w, n)
            where w <> ''
            order by n
            limit 8
          ),
          ' & '
        ),
        ''
      ) as words,
      btrim(left(query, 100)) as raw
  ),
  -- Members whose name contains the whole query.
  named as (
    select '<@' || p.id::text || '>' as token
    from q
    join public.club_members cm on cm.club_id = club
    join public.profiles p on p.id = cm.profile_id
    where char_length(q.raw) >= 2
      and position(lower(q.raw) in lower(p.display_name)) > 0
    limit 5
  ),
  found as (
    select m.*
    from q
    join public.channels c on c.club_id = club
    join public.messages m on m.channel_id = c.id
    where q.words is not null
      and to_tsvector('simple', regexp_replace(m.body, '<[@#][^>]*>', ' ', 'g'))
        @@ to_tsquery('simple', q.words)
    union
    select m.*
    from named
    join public.channels c on c.club_id = club
    join public.messages m
      on m.channel_id = c.id and position(named.token in m.body) > 0
  )
  select * from found
  order by created_at desc
  limit 30;
$$;

revoke all on function public.search_messages(uuid, text) from public, anon;
grant execute on function public.search_messages(uuid, text) to authenticated;
