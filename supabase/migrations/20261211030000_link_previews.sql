-- Link previews.
--
-- A message's preview is stored with it, as the page's title and whatever
-- else it offered. Nobody signed in can write one: the app's server fetches
-- the page and saves the result with the secret key, so a preview always
-- says what the page said. Members get no insert or update on the column.
alter table public.messages
  add column link_preview jsonb;

-- Every page fetched, by address, so a link shared ten times is fetched
-- once. Pages with nothing to show are kept too, for a shorter time.
-- 'pending' marks a fetch that's under way.
create table public.link_previews (
  url text primary key check (char_length(url) <= 2000),
  status text not null check (status in ('pending', 'ok', 'none')),
  preview jsonb,
  -- Who caused the fetch: what the hourly limit counts.
  requested_by uuid references public.profiles (id) on delete set null,
  fetched_at timestamptz not null default now()
);

create index link_previews_requested_idx
  on public.link_previews (requested_by, fetched_at);

-- It lists addresses shared in private channels, so it's the server's
-- alone: row-level security with no policies, and no grants.
alter table public.link_previews enable row level security;
revoke all on public.link_previews from anon, authenticated;
grant select, insert, update, delete on public.link_previews to service_role;
grant select, update (link_preview) on public.messages to service_role;
