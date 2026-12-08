-- Adds every signed-up account to Lockside Runners and its seeded channels.
-- Stage 1 only: invite links replace this in stage 3. Safe to run twice.
--   npx supabase db query --remote -f scripts/join-test-accounts.sql
with club as (
  select id from public.clubs where name = 'Lockside Runners'
), people as (
  select id from public.profiles where user_id is not null
), joined_club as (
  insert into public.club_members (club_id, profile_id)
  select club.id, people.id from club, people
  on conflict do nothing
  returning 1
), joined_channels as (
  insert into public.channel_members (channel_id, profile_id)
  select ch.id, people.id
  from public.channels ch join club on ch.club_id = club.id, people
  on conflict do nothing
  returning 1
)
select
  (select count(*) from people) as accounts,
  (select count(*) from joined_club) as added_to_club,
  (select count(*) from joined_channels) as added_to_channels;
