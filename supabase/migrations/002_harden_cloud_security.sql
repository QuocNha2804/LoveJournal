-- Love Journal Security Hardening
-- 1. Switch couple-media bucket to Private with member-only SELECT RLS
update storage.buckets
set public = false
where id = 'couple-media';

drop policy if exists "couple_media_select_public" on storage.objects;
drop policy if exists "couple_media_select_member" on storage.objects;

create policy "couple_media_select_member" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'couple-media'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_couple_member(((storage.foldername(name))[1])::uuid))
  );

-- Migrate any existing public/signed Supabase URLs to canonical storage://couple-media/... paths
update public.couples
set
  partner_a_avatar = regexp_replace(partner_a_avatar, '^https?://[^/]+/storage/v1/object/(public|sign)/couple-media/([^?]+).*$', 'storage://couple-media/\2'),
  partner_b_avatar = regexp_replace(partner_b_avatar, '^https?://[^/]+/storage/v1/object/(public|sign)/couple-media/([^?]+).*$', 'storage://couple-media/\2')
where partner_a_avatar like '%/storage/v1/object/%/couple-media/%'
   or partner_b_avatar like '%/storage/v1/object/%/couple-media/%';

update public.foods
set image = regexp_replace(image, '^https?://[^/]+/storage/v1/object/(public|sign)/couple-media/([^?]+).*$', 'storage://couple-media/\2')
where image like '%/storage/v1/object/%/couple-media/%';

update public.places
set image = regexp_replace(image, '^https?://[^/]+/storage/v1/object/(public|sign)/couple-media/([^?]+).*$', 'storage://couple-media/\2')
where image like '%/storage/v1/object/%/couple-media/%';

update public.diary_notes
set image = regexp_replace(image, '^https?://[^/]+/storage/v1/object/(public|sign)/couple-media/([^?]+).*$', 'storage://couple-media/\2')
where image like '%/storage/v1/object/%/couple-media/%';

-- 2. Rate-limit tracking table for failed invite code attempts (private schema)
create table if not exists private.invite_join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index if not exists idx_invite_join_attempts_user_time
  on private.invite_join_attempts (user_id, attempted_at desc);

-- Upgrade invite code generator to 8 cryptographically random characters
create or replace function private.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  raw_bytes bytea := extensions.gen_random_bytes(8);
  code text := '';
  i int;
begin
  for i in 0..7 loop
    code := code || substr(chars, 1 + (get_byte(raw_bytes, i) % length(chars)), 1);
  end loop;
  return code;
end;
$$;
revoke all on function private.generate_invite_code() from public, anon, authenticated;

-- Upgrade join_couple_by_code with rate limiting (max 5 failed attempts per 15 min)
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
  v_failed_count int;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED';
  end if;

  -- Clean up stale attempts older than 1 hour for this user
  delete from private.invite_join_attempts
  where user_id = v_uid
    and attempted_at < now() - interval '1 hour';

  -- Enforce max 5 failed attempts in 15 minutes
  select count(*) into v_failed_count
  from private.invite_join_attempts
  where user_id = v_uid
    and attempted_at >= now() - interval '15 minutes';

  if v_failed_count >= 5 then
    raise exception 'RATE_LIMITED';
  end if;

  if length(v_clean) < 6 then
    insert into private.invite_join_attempts (user_id) values (v_uid);
    raise exception 'INVALID_INVITE_CODE';
  end if;

  select id, invite_code into v_couple_id, v_invite_code
  from public.couples
  where upper(invite_code) = v_clean
  limit 1;

  if v_couple_id is null then
    insert into private.invite_join_attempts (user_id) values (v_uid);
    raise exception 'INVALID_INVITE_CODE';
  end if;

  if exists (
    select 1 from public.couple_members
    where couple_id = v_couple_id and user_id = v_uid
  ) then
    delete from private.invite_join_attempts where user_id = v_uid;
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

  delete from private.invite_join_attempts where user_id = v_uid;

  return jsonb_build_object('id', v_couple_id, 'invite_code', v_invite_code);
end;
$$;
revoke all on function public.join_couple_by_code(text) from public, anon;
grant execute on function public.join_couple_by_code(text) to authenticated;
