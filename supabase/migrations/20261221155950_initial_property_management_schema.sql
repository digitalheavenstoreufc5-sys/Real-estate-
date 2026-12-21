-- Real Estate Pro — initial production schema, RLS, indexes and Storage policies.
-- Public access rule: anonymous/unprivileged roles can read ONLY properties where
-- is_published = true AND status = 'available'. Admins are explicitly listed in
-- public.admin_users (never auto-populated on signup) and checked via is_admin().

create extension if not exists pg_trgm with schema extensions;

-- ===========================================================================
-- Tables
-- ===========================================================================

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper: is the current authenticated user an admin?
-- SECURITY DEFINER so RLS policies on other tables can check admin_users safely.
-- admin_users itself never calls is_admin(), preventing policy recursion.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admin_users as au
    where au.user_id = auth.uid()
  );
$$;

create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  site_name text not null default 'Real Estate Pro',
  tagline text default 'Homes, shops, offices and industrial spaces — directly on WhatsApp',
  whatsapp_number text not null default ''
    check (whatsapp_number = '' or whatsapp_number ~ '^[0-9]{8,15}$'),
  contact_email text,
  contact_address text,
  business_hours text,
  hero_title text,
  hero_subtitle text,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  raw_text text not null default '',
  property_count integer not null default 0,
  created_at timestamptz not null default now()
);

create sequence if not exists public.property_code_seq start with 1001 minvalue 1001;

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  property_code text not null unique default ('REP-' || nextval('public.property_code_seq')::text),
  slug text unique,
  title text not null check (char_length(btrim(title)) > 0),
  description text,

  -- sale / rent / lease
  listing_type text check (listing_type in ('sale', 'rent', 'lease')),

  -- category & physical configuration
  category text check (category in ('residential', 'commercial', 'industrial')),
  property_type text check (property_type in (
    'apartment', 'builder_floor', 'independent_house', 'villa', 'bungalow',
    'penthouse', 'studio', 'plot', 'office', 'shop', 'showroom',
    'commercial_building', 'warehouse', 'industrial_shed', 'factory',
    'coworking', 'other'
  )),
  bhk numeric(4, 1) check (bhk is null or (bhk >= 0 and bhk <= 50)),
  bathrooms numeric(3, 1) check (bathrooms is null or bathrooms >= 0),
  balconies integer check (balconies is null or balconies >= 0),

  -- lifecycle & publication
  status text not null default 'available'
    check (status in ('available', 'sold', 'rented', 'reserved', 'unavailable')),
  is_published boolean not null default false,
  featured boolean not null default false,
  is_demo boolean not null default false,

  -- pricing (stored in INR; null means not stated — never invented)
  price numeric(14, 2) check (price is null or price >= 0),
  price_on_request boolean not null default false,
  price_negotiable boolean not null default false,
  deposit numeric(14, 2) check (deposit is null or deposit >= 0),
  deposit_terms text,
  maintenance numeric(12, 2) check (maintenance is null or maintenance >= 0),

  -- size & building details
  area_sqft numeric(12, 2) check (area_sqft is null or area_sqft > 0),
  area_type text check (area_type in ('carpet', 'built_up', 'super_built_up', 'plot')),
  furnishing text check (furnishing in ('unfurnished', 'semi_furnished', 'fully_furnished')),
  floor_number integer check (floor_number is null or floor_number between -10 and 500),
  total_floors integer check (total_floors is null or total_floors between 1 and 500),
  parking text,
  facing text,
  possession_status text check (possession_status in ('ready_to_move', 'immediate', 'under_construction')),
  property_age text,

  -- location
  locality text,
  city text,
  state text,
  pincode text check (pincode is null or pincode ~ '^[0-9]{6}$'),
  address text,
  landmark text,

  -- extras (public-safe only — broker/owner details live in property_private_details)
  other_details text,
  amenities text[] not null default '{}'::text[],
  tenant_preference text,
  brokerage text,

  import_batch_id uuid references public.import_batches(id) on delete set null,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text not null unique,
  url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.property_private_details (
  property_id uuid primary key references public.properties(id) on delete cascade,
  broker_name text,
  broker_phone text,
  owner_name text,
  owner_phone text,
  internal_notes text,
  source_message text,
  updated_at timestamptz not null default now()
);

-- ===========================================================================
-- Triggers
-- ===========================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.set_property_slug()
returns trigger
language plpgsql
as $$
declare
  base text;
begin
  if tg_op = 'INSERT' or new.slug is null or btrim(new.slug) = '' then
    base := lower(regexp_replace(coalesce(new.title, 'property'), '[^a-zA-Z0-9]+', '-', 'g'));
    base := trim(both '-' from base);
    if base = '' then
      base := 'property';
    end if;
    base := left(base, 70);
    new.slug := base || '-' || lower(new.property_code);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

drop trigger if exists trg_properties_slug on public.properties;
create trigger trg_properties_slug
  before insert or update on public.properties
  for each row execute function public.set_property_slug();

drop trigger if exists trg_private_details_updated_at on public.property_private_details;
create trigger trg_private_details_updated_at
  before update on public.property_private_details
  for each row execute function public.set_updated_at();

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- Indexes
-- ===========================================================================

create index if not exists idx_properties_public_catalog
  on public.properties (featured desc, created_at desc)
  where is_published = true and status = 'available';
create index if not exists idx_properties_status on public.properties (status);
create index if not exists idx_properties_listing_type on public.properties (listing_type);
create index if not exists idx_properties_category on public.properties (category);
create index if not exists idx_properties_property_type on public.properties (property_type);
create index if not exists idx_properties_bhk on public.properties (bhk);
create index if not exists idx_properties_price on public.properties (price);
create index if not exists idx_properties_area_sqft on public.properties (area_sqft);
create index if not exists idx_properties_locality on public.properties (lower(locality));
create index if not exists idx_properties_city on public.properties (lower(city));
create index if not exists idx_properties_import_batch on public.properties (import_batch_id);
create index if not exists idx_properties_title_trgm
  on public.properties using gin (title extensions.gin_trgm_ops);
create index if not exists idx_property_images_property
  on public.property_images (property_id, sort_order);
create index if not exists idx_import_batches_created on public.import_batches (created_at desc);

-- ===========================================================================
-- Row-Level Security and explicit privileges
-- ===========================================================================

alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.import_batches enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.property_private_details enable row level security;

-- admin_users: users may only see whether THEY are an admin. Only service role
-- (or SQL migrations) can grant/revoke admin rights.
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

drop policy if exists admin_users_select_self on public.admin_users;
create policy admin_users_select_self
  on public.admin_users for select to authenticated
  using (user_id = auth.uid());

-- is_admin() executes as function owner so it can read admin_users internally.
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- site_settings: public business info (WhatsApp number, brand name) is readable
-- by everyone; only admins can modify it.
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

drop policy if exists site_settings_select_public on public.site_settings;
create policy site_settings_select_public
  on public.site_settings for select to anon, authenticated
  using (true);

drop policy if exists site_settings_insert_admin on public.site_settings;
create policy site_settings_insert_admin
  on public.site_settings for insert to authenticated
  with check (public.is_admin());

drop policy if exists site_settings_update_admin on public.site_settings;
create policy site_settings_update_admin
  on public.site_settings for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- import_batches: broker raw messages may include phone numbers -> admin only.
revoke all on public.import_batches from anon, authenticated;
grant select, insert, update, delete on public.import_batches to authenticated;

drop policy if exists import_batches_select_admin on public.import_batches;
create policy import_batches_select_admin
  on public.import_batches for select to authenticated
  using (public.is_admin());

drop policy if exists import_batches_insert_admin on public.import_batches;
create policy import_batches_insert_admin
  on public.import_batches for insert to authenticated
  with check (public.is_admin());

drop policy if exists import_batches_update_admin on public.import_batches;
create policy import_batches_update_admin
  on public.import_batches for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists import_batches_delete_admin on public.import_batches;
create policy import_batches_delete_admin
  on public.import_batches for delete to authenticated
  using (public.is_admin());

-- properties: public sees ONLY published AND available; admins see and manage all.
revoke all on public.properties from anon, authenticated;
grant select on public.properties to anon, authenticated;
grant insert, update, delete on public.properties to authenticated;

drop policy if exists properties_select_public_available on public.properties;
create policy properties_select_public_available
  on public.properties for select to anon, authenticated
  using (is_published = true and status = 'available');

drop policy if exists properties_select_admin on public.properties;
create policy properties_select_admin
  on public.properties for select to authenticated
  using (public.is_admin());

drop policy if exists properties_insert_admin on public.properties;
create policy properties_insert_admin
  on public.properties for insert to authenticated
  with check (public.is_admin());

drop policy if exists properties_update_admin on public.properties;
create policy properties_update_admin
  on public.properties for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists properties_delete_admin on public.properties;
create policy properties_delete_admin
  on public.properties for delete to authenticated
  using (public.is_admin());

-- property_images: publicly readable only when parent property is public-visible.
revoke all on public.property_images from anon, authenticated;
grant select on public.property_images to anon, authenticated;
grant insert, update, delete on public.property_images to authenticated;

drop policy if exists property_images_select_public on public.property_images;
create policy property_images_select_public
  on public.property_images for select to anon, authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_images.property_id
        and p.is_published = true
        and p.status = 'available'
    )
  );

drop policy if exists property_images_select_admin on public.property_images;
create policy property_images_select_admin
  on public.property_images for select to authenticated
  using (public.is_admin());

drop policy if exists property_images_insert_admin on public.property_images;
create policy property_images_insert_admin
  on public.property_images for insert to authenticated
  with check (public.is_admin());

drop policy if exists property_images_update_admin on public.property_images;
create policy property_images_update_admin
  on public.property_images for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists property_images_delete_admin on public.property_images;
create policy property_images_delete_admin
  on public.property_images for delete to authenticated
  using (public.is_admin());

-- property_private_details: NEVER accessible to anon; admin-only.
revoke all on public.property_private_details from anon, authenticated;
grant select, insert, update, delete on public.property_private_details to authenticated;

drop policy if exists property_private_details_select_admin on public.property_private_details;
create policy property_private_details_select_admin
  on public.property_private_details for select to authenticated
  using (public.is_admin());

drop policy if exists property_private_details_insert_admin on public.property_private_details;
create policy property_private_details_insert_admin
  on public.property_private_details for insert to authenticated
  with check (public.is_admin());

drop policy if exists property_private_details_update_admin on public.property_private_details;
create policy property_private_details_update_admin
  on public.property_private_details for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists property_private_details_delete_admin on public.property_private_details;
create policy property_private_details_delete_admin
  on public.property_private_details for delete to authenticated
  using (public.is_admin());

-- Sequence permissions (only used by inserts; RLS blocks non-admin inserts).
revoke all on sequence public.property_code_seq from anon;
grant usage on sequence public.property_code_seq to authenticated;

-- ===========================================================================
-- Supabase Storage: property-images bucket
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists property_images_storage_public_read on storage.objects;
create policy property_images_storage_public_read
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'property-images');

drop policy if exists property_images_storage_admin_insert on storage.objects;
create policy property_images_storage_admin_insert
  on storage.objects for insert to authenticated
  with check (bucket_id = 'property-images' and public.is_admin());

drop policy if exists property_images_storage_admin_update on storage.objects;
create policy property_images_storage_admin_update
  on storage.objects for update to authenticated
  using (bucket_id = 'property-images' and public.is_admin())
  with check (bucket_id = 'property-images' and public.is_admin());

drop policy if exists property_images_storage_admin_delete on storage.objects;
create policy property_images_storage_admin_delete
  on storage.objects for delete to authenticated
  using (bucket_id = 'property-images' and public.is_admin());
