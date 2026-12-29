-- Love Journal / Nhat Ky Doi Minh — Cloud Sync Schema
create schema if not exists private;
grant usage on schema private to authenticated;

-- Tables
create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  partner_a_name text not null default '',
  partner_a_avatar text,
  partner_b_name text not null default '',
  partner_b_avatar text,
  start_date text not null,
  couple_bio text,
  custom_categories text[] not null default '{}',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_couples_created_by on public.couples (created_by);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'partner')),
  display_email text,
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);
create index if not exists idx_couple_members_user_id on public.couple_members (user_id);

create table if not exists public.foods (
  id text primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  name text not null,
  image text,
  notes text,
  rating smallint not null default 5 check (rating between 1 and 5),
  date text,
  tags text[] not null default '{}',
  place_id text,
  is_favorite boolean not null default false,
  is_wishlist boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_foods_couple_id on public.foods (couple_id);

create table if not exists public.places (
  id text primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  name text not null,
  category text not null default 'food',
  address text,
  lat double precision,
  lng double precision,
  image text,
  notes text,
  rating smallint not null default 5 check (rating between 1 and 5),
  visit_date text,
  tags text[] not null default '{}',
  is_favorite boolean not null default false,
  is_wishlist boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_places_couple_id on public.places (couple_id);

create table if not exists public.diary_notes (
  id text primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  date text not null,
  title text not null,
  content text not null default '',
  mood text not null default '🥰',
  image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_diary_notes_couple_id on public.diary_notes (couple_id);

-- Private helper functions
create or replace function private.is_couple_member(target_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.couple_members
    where couple_id = target_couple_id
      and user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_couple_member(uuid) from public, anon;
grant execute on function private.is_couple_member(uuid) to authenticated;

create or replace function private.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := '';
  i int;
begin
  for i in 1..6 loop
    code := code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
  end loop;
  return code;
end;
$$;
revoke all on function private.generate_invite_code() from public, anon, authenticated;

-- Enable RLS
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.foods enable row level security;
alter table public.places enable row level security;
alter table public.diary_notes enable row level security;

-- Grants for Data API (explicit, paired with strict RLS)
grant select, insert, update, delete on public.couples, public.couple_members, public.foods, public.places, public.diary_notes to authenticated;

-- Policies: couples
create policy "couples_select_member" on public.couples
  for select to authenticated
  using ((select private.is_couple_member(id)));

create policy "couples_update_member" on public.couples
  for update to authenticated
  using ((select private.is_couple_member(id)))
  with check ((select private.is_couple_member(id)));

-- Policies: couple_members
create policy "couple_members_select_member" on public.couple_members
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_couple_member(couple_id))
  );

create policy "couple_members_delete_self" on public.couple_members
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Policies: foods
create policy "foods_select_member" on public.foods
  for select to authenticated
  using ((select private.is_couple_member(couple_id)));

create policy "foods_insert_member" on public.foods
  for insert to authenticated
  with check ((select private.is_couple_member(couple_id)));

create policy "foods_update_member" on public.foods
  for update to authenticated
  using ((select private.is_couple_member(couple_id)))
  with check ((select private.is_couple_member(couple_id)));

create policy "foods_delete_member" on public.foods
  for delete to authenticated
  using ((select private.is_couple_member(couple_id)));

-- Policies: places
create policy "places_select_member" on public.places
  for select to authenticated
  using ((select private.is_couple_member(couple_id)));

create policy "places_insert_member" on public.places
  for insert to authenticated
  with check ((select private.is_couple_member(couple_id)));

create policy "places_update_member" on public.places
  for update to authenticated
  using ((select private.is_couple_member(couple_id)))
  with check ((select private.is_couple_member(couple_id)));

create policy "places_delete_member" on public.places
  for delete to authenticated
  using ((select private.is_couple_member(couple_id)));

-- Policies: diary_notes
create policy "diary_notes_select_member" on public.diary_notes
  for select to authenticated
  using ((select private.is_couple_member(couple_id)));

create policy "diary_notes_insert_member" on public.diary_notes
  for insert to authenticated
  with check ((select private.is_couple_member(couple_id)));

create policy "diary_notes_update_member" on public.diary_notes
  for update to authenticated
  using ((select private.is_couple_member(couple_id)))
  with check ((select private.is_couple_member(couple_id)));

create policy "diary_notes_delete_member" on public.diary_notes
  for delete to authenticated
  using ((select private.is_couple_member(couple_id)));

-- RPC: create_couple_space
create or replace function public.create_couple_space(
  p_partner_a_name text,
  p_partner_b_name text,
  p_start_date text,
  p_couple_bio text default null,
  p_partner_a_avatar text default null,
  p_partner_b_avatar text default null,
  p_custom_categories text[] default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_couple_id uuid;
  v_code text;
  v_attempts int := 0;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if exists (select 1 from public.couple_members where user_id = v_uid) then
    raise exception 'ALREADY_IN_COUPLE';
  end if;

  select email into v_email from auth.users where id = v_uid;

  loop
    v_attempts := v_attempts + 1;
    v_code := private.generate_invite_code();
    exit when not exists (select 1 from public.couples where invite_code = v_code);
    if v_attempts > 25 then
      raise exception 'CODE_GENERATION_FAILED';
    end if;
  end loop;

  insert into public.couples (
    invite_code,
    partner_a_name,
    partner_a_avatar,
    partner_b_name,
    partner_b_avatar,
    start_date,
    couple_bio,
    custom_categories,
    created_by
  )
  values (
    v_code,
    coalesce(p_partner_a_name, ''),
    p_partner_a_avatar,
    coalesce(p_partner_b_name, ''),
    p_partner_b_avatar,
    coalesce(p_start_date, to_char(now(), 'YYYY-MM-DD')),
    p_couple_bio,
    coalesce(p_custom_categories, '{}'),
    v_uid
  )
  returning id into v_couple_id;

  insert into public.couple_members (couple_id, user_id, role, display_email)
  values (v_couple_id, v_uid, 'owner', v_email);

  return jsonb_build_object('id', v_couple_id, 'invite_code', v_code);
end;
$$;
revoke all on function public.create_couple_space(text, text, text, text, text, text, text[]) from public, anon;
grant execute on function public.create_couple_space(text, text, text, text, text, text, text[]) to authenticated;

-- RPC: join_couple_by_code
create or replace function public.join_couple_by_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_clean text := upper(trim(coalesce(p_code, '')));
  v_couple_id uuid;
  v_invite_code text;
  v_member_count int;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if length(v_clean) < 4 then
    raise exception 'INVALID_INVITE_CODE';
  end if;

  select id, invite_code into v_couple_id, v_invite_code
  from public.couples
  where upper(invite_code) = v_clean
  limit 1;

  if v_couple_id is null then
    raise exception 'INVALID_INVITE_CODE';
  end if;

  if exists (
    select 1 from public.couple_members
    where couple_id = v_couple_id and user_id = v_uid
  ) then
    return jsonb_build_object('id', v_couple_id, 'invite_code', v_invite_code);
  end if;

  if exists (select 1 from public.couple_members where user_id = v_uid) then
    raise exception 'ALREADY_IN_COUPLE';
  end if;

  select count(*) into v_member_count
  from public.couple_members
  where couple_id = v_couple_id;

  if v_member_count >= 2 then
    raise exception 'COUPLE_FULL';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.couple_members (couple_id, user_id, role, display_email)
  values (v_couple_id, v_uid, 'partner', v_email);

  return jsonb_build_object('id', v_couple_id, 'invite_code', v_invite_code);
end;
$$;
revoke all on function public.join_couple_by_code(text) from public, anon;
grant execute on function public.join_couple_by_code(text) to authenticated;

-- RPC: regenerate_invite_code
create or replace function public.regenerate_invite_code(p_couple_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_attempts int := 0;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  if not private.is_couple_member(p_couple_id) then
    raise exception 'FORBIDDEN';
  end if;

  loop
    v_attempts := v_attempts + 1;
    v_code := private.generate_invite_code();
    exit when not exists (select 1 from public.couples where invite_code = v_code);
    if v_attempts > 25 then
      raise exception 'CODE_GENERATION_FAILED';
    end if;
  end loop;

  update public.couples
  set invite_code = v_code, updated_at = now()
  where id = p_couple_id;

  return v_code;
end;
$$;
revoke all on function public.regenerate_invite_code(uuid) from public, anon;
grant execute on function public.regenerate_invite_code(uuid) to authenticated;

-- Realtime replication
alter table public.couples replica identity full;
alter table public.couple_members replica identity full;
alter table public.foods replica identity full;
alter table public.places replica identity full;
alter table public.diary_notes replica identity full;

do $$
declare
  t text;
begin
  foreach t in array array['couples', 'couple_members', 'foods', 'places', 'diary_notes'] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Storage bucket: couple-media
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'couple-media',
  'couple-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies
create policy "couple_media_select_public" on storage.objects
  for select to public
  using (bucket_id = 'couple-media');

create policy "couple_media_insert_member" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'couple-media'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_couple_member(((storage.foldername(name))[1])::uuid))
  );

create policy "couple_media_update_member" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'couple-media'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_couple_member(((storage.foldername(name))[1])::uuid))
  )
  with check (
    bucket_id = 'couple-media'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_couple_member(((storage.foldername(name))[1])::uuid))
  );

create policy "couple_media_delete_member" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'couple-media'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_couple_member(((storage.foldername(name))[1])::uuid))
  );
