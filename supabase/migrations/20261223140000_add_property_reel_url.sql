-- Optional public video/reel link. Existing listings stay unchanged.
alter table public.properties add column if not exists reel_url text;
