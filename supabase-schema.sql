-- Preparation: service-only CMS sessions, login throttling and private media staging.
begin;

create table if not exists public.portfolio_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;
grant usage on schema portfolio_private to service_role;

create table if not exists public.portfolio_admin_sessions (
  token_hash text primary key,
  auth_session_id uuid not null references auth.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists portfolio_admin_sessions_expiry_idx
  on public.portfolio_admin_sessions (expires_at);
create index if not exists portfolio_admin_sessions_auth_session_idx
  on public.portfolio_admin_sessions (auth_session_id);
create index if not exists portfolio_admin_sessions_user_idx
  on public.portfolio_admin_sessions (user_id);
alter table public.portfolio_admin_sessions enable row level security;
revoke all on public.portfolio_admin_sessions from public, anon, authenticated, service_role;
grant select, insert, delete on public.portfolio_admin_sessions to service_role;

create table if not exists portfolio_private.login_attempts (
  window_start timestamptz not null,
  client_key text not null,
  attempts integer not null,
  primary key (window_start, client_key)
);
alter table portfolio_private.login_attempts enable row level security;
revoke all on portfolio_private.login_attempts from public, anon, authenticated;
grant select, insert, update, delete on portfolio_private.login_attempts to service_role;

create or replace function public.portfolio_allow_login(client_key text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  bucket_start timestamptz := date_bin('15 minutes', statement_timestamp(), '2000-01-01 UTC');
  tally integer;
begin
  if client_key is null or client_key !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  delete from portfolio_private.login_attempts where window_start < bucket_start;
  delete from public.portfolio_admin_sessions where expires_at <= statement_timestamp();

  insert into portfolio_private.login_attempts as a values (bucket_start, client_key, 1)
  on conflict on constraint login_attempts_pkey do update set attempts = a.attempts + 1
    where a.attempts < 5
  returning attempts into tally;
  if not found then return false; end if;

  insert into portfolio_private.login_attempts as a values (bucket_start, 'all', 1)
  on conflict on constraint login_attempts_pkey do update set attempts = a.attempts + 1
    where a.attempts < 40
  returning attempts into tally;
  return found;
end;
$$;
revoke all on function public.portfolio_allow_login(text) from public, anon, authenticated;
grant execute on function public.portfolio_allow_login(text) to service_role;

-- Only the internal helper needs read access to the Auth session and user tables.
create or replace function portfolio_private.active_admin_session(token_digest text, admin_id uuid)
returns uuid
language sql stable
security definer
set search_path = ''
as $$
  select a.auth_session_id
  from public.portfolio_admin_sessions a
  join auth.sessions s on s.id = a.auth_session_id and s.user_id = a.user_id
  join auth.users u on u.id = a.user_id
  where a.token_hash = token_digest and a.user_id = admin_id
    and a.expires_at > statement_timestamp()
    and (s.not_after is null or s.not_after > statement_timestamp())
    and (u.banned_until is null or u.banned_until <= statement_timestamp())
    and u.email_confirmed_at is not null
    and not coalesce(u.is_anonymous, false)
    and u.deleted_at is null;
$$;
revoke all on function portfolio_private.active_admin_session(text, uuid) from public, anon, authenticated;
grant execute on function portfolio_private.active_admin_session(text, uuid) to service_role;

create or replace function public.portfolio_admin_session_id(token_digest text, admin_id uuid)
returns uuid
language sql stable
security invoker
set search_path = ''
as $$
  select portfolio_private.active_admin_session(token_digest, admin_id);
$$;
revoke all on function public.portfolio_admin_session_id(text, uuid) from public, anon, authenticated;
grant execute on function public.portfolio_admin_session_id(text, uuid) to service_role;

-- Keep the existing public media bucket and URLs. New uploads land in a private bucket
-- until the server validates their bytes and publishes a new object.
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit)
values ('portfolio-upload-staging', 'portfolio-upload-staging', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "Portfolio media uses server-authorized storage" on storage.objects;
create policy "Portfolio media uses server-authorized storage" on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id not in ('portfolio-media', 'portfolio-upload-staging'))
  with check (bucket_id not in ('portfolio-media', 'portfolio-upload-staging'));

commit;

-- Cutover: apply after confirming the deployed site uses its service-role credential.
begin;

alter table public.portfolio_state enable row level security;
revoke all on public.portfolio_state from public, anon, authenticated, service_role;
grant select, update on public.portfolio_state to service_role;

commit;
