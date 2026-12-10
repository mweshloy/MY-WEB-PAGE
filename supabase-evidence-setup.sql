create table if not exists public.project_evidence (
  id uuid primary key default gen_random_uuid(),
  project_slug text not null check (
    project_slug in ('response-dashboard', 'execution-journal', 'responsive-portfolio')
  ),
  evidence_type text not null check (evidence_type in ('image', 'link', 'note')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '',
  url text,
  storage_path text,
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users(id),
  constraint project_evidence_content_matches_type check (
    (evidence_type = 'image' and storage_path is not null and url is null)
    or (evidence_type = 'link' and url ~* '^https?://' and storage_path is null)
    or (
      evidence_type = 'note'
      and char_length(btrim(description)) > 0
      and url is null
      and storage_path is null
    )
  )
);

create index if not exists project_evidence_project_created_idx
  on public.project_evidence (project_slug, created_at desc);

create table if not exists public.project_evidence_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.project_evidence_viewers (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.project_evidence_visits (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (
    display_name = btrim(display_name)
    and char_length(display_name) between 1 and 80
  ),
  email text not null check (
    email = lower(email)
    and char_length(email) between 3 and 254
  ),
  viewed_at timestamptz not null default now()
);

create table if not exists public.project_evidence_reactions (
  evidence_id uuid not null references public.project_evidence(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (evidence_id, user_id)
);

alter table public.project_evidence enable row level security;
alter table public.project_evidence_admins enable row level security;
alter table public.project_evidence_viewers enable row level security;
alter table public.project_evidence_visits enable row level security;
alter table public.project_evidence_reactions enable row level security;
revoke all on public.project_evidence_admins, public.project_evidence_viewers from anon, authenticated;
revoke all on public.project_evidence_reactions from anon, authenticated;
revoke all on public.project_evidence_visits from public, anon, authenticated;
grant insert (display_name, email) on public.project_evidence_visits to anon, authenticated;
grant select on public.project_evidence_visits to authenticated;

drop policy if exists "Visitors can record evidence views" on public.project_evidence_visits;
create policy "Visitors can record evidence views"
  on public.project_evidence_visits
  for insert
  to anon, authenticated
  with check (true);

create or replace function public.is_project_evidence_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.project_evidence_admins
    where user_id = auth.uid()
  );
$$;

create or replace function public.is_project_evidence_viewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_project_evidence_admin()
    or exists (
      select 1
      from public.project_evidence_viewers
      where user_id = auth.uid()
    );
$$;

revoke all on function public.is_project_evidence_admin() from public, anon;
grant execute on function public.is_project_evidence_admin() to authenticated;
revoke all on function public.is_project_evidence_viewer() from public, anon;
grant execute on function public.is_project_evidence_viewer() to authenticated;

drop policy if exists "Evidence admins can view visitor log" on public.project_evidence_visits;
create policy "Evidence admins can view visitor log"
  on public.project_evidence_visits
  for select
  to authenticated
  using (public.is_project_evidence_admin());

revoke all on public.project_evidence from anon;
grant select on public.project_evidence to anon;
grant select on public.project_evidence to authenticated;
grant insert, update, delete on public.project_evidence to authenticated;

drop policy if exists "Public can view project evidence" on public.project_evidence;
drop policy if exists "Approved viewers can view project evidence" on public.project_evidence;
create policy "Public can view project evidence"
  on public.project_evidence
  for select
  to anon
  using (true);
create policy "Approved viewers can view project evidence"
  on public.project_evidence
  for select
  to authenticated
  using (public.is_project_evidence_viewer());

drop policy if exists "Evidence admins can add project evidence" on public.project_evidence;
create policy "Evidence admins can add project evidence"
  on public.project_evidence
  for insert
  to authenticated
  with check (
    public.is_project_evidence_admin()
    and created_by = auth.uid()
  );

drop policy if exists "Evidence admins can edit project evidence" on public.project_evidence;
create policy "Evidence admins can edit project evidence"
  on public.project_evidence
  for update
  to authenticated
  using (public.is_project_evidence_admin())
  with check (public.is_project_evidence_admin());

drop policy if exists "Evidence admins can delete project evidence" on public.project_evidence;
create policy "Evidence admins can delete project evidence"
  on public.project_evidence
  for delete
  to authenticated
  using (public.is_project_evidence_admin());

drop policy if exists "Approved viewers can add own evidence reactions" on public.project_evidence_reactions;
create policy "Approved viewers can add own evidence reactions"
  on public.project_evidence_reactions
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.is_project_evidence_viewer()
  );

drop policy if exists "Viewers can remove own evidence reactions" on public.project_evidence_reactions;
create policy "Viewers can remove own evidence reactions"
  on public.project_evidence_reactions
  for delete
  to authenticated
  using (
    user_id = auth.uid()
    and public.is_project_evidence_viewer()
  );

grant insert, delete on public.project_evidence_reactions to authenticated;

create or replace function public.project_evidence_reaction_summary()
returns table (
  evidence_id uuid,
  reaction_count bigint,
  reacted_by_viewer boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    reaction.evidence_id,
    count(*)::bigint,
    bool_or(reaction.user_id = auth.uid())
  from public.project_evidence_reactions as reaction
  where public.is_project_evidence_viewer()
  group by reaction.evidence_id;
$$;

revoke all on function public.project_evidence_reaction_summary() from public, anon;
grant execute on function public.project_evidence_reaction_summary() to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'project-evidence',
  'project-evidence',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Approved viewers can view project images" on storage.objects;
drop policy if exists "Public can view project images" on storage.objects;
create policy "Public can view project images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'project-evidence');

drop policy if exists "Evidence admins can upload project images" on storage.objects;
create policy "Evidence admins can upload project images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'project-evidence'
    and (storage.foldername(name))[1] in (
      'response-dashboard', 'execution-journal', 'responsive-portfolio'
    )
    and public.is_project_evidence_admin()
  );

drop policy if exists "Evidence admins can delete project images" on storage.objects;
create policy "Evidence admins can delete project images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'project-evidence'
    and public.is_project_evidence_admin()
  );

create table if not exists public.project_evidence_access_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (
    email = lower(email)
    and char_length(email) between 3 and 254
  ),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  message text not null default '' check (char_length(message) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  submitted_at timestamptz not null default now(),
  owner_notified_at timestamptz,
  auth_user_id uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null
);

create index if not exists project_evidence_access_requests_status_submitted_idx
  on public.project_evidence_access_requests (status, submitted_at);

create table if not exists public.project_evidence_access_request_limits (
  scope text not null check (scope in ('email', 'ip')),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 1 check (request_count > 0),
  primary key (scope, key_hash)
);

create index if not exists project_evidence_access_request_limits_window_idx
  on public.project_evidence_access_request_limits (window_started_at);

alter table public.project_evidence_access_requests enable row level security;
alter table public.project_evidence_access_request_limits enable row level security;
revoke all on public.project_evidence_access_requests, public.project_evidence_access_request_limits
  from anon, authenticated;
grant all on public.project_evidence_access_requests, public.project_evidence_access_request_limits
  to service_role;

create or replace function public.consume_project_evidence_request_limit(
  p_scope text,
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_count integer;
begin
  if p_scope is null
    or p_scope not in ('email', 'ip')
    or p_key_hash is null
    or p_key_hash !~ '^[0-9a-f]{64}$'
    or p_limit is null
    or p_limit < 1
    or p_limit > 10
    or p_window_seconds is null
    or p_window_seconds < 1
    or p_window_seconds > 86400
  then
    raise exception 'Invalid request limit parameters.';
  end if;

  delete from public.project_evidence_access_request_limits
  where window_started_at < now() - interval '24 hours';

  insert into public.project_evidence_access_request_limits as limits (
    scope,
    key_hash,
    window_started_at,
    request_count
  )
  values (p_scope, p_key_hash, now(), 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then now()
        else limits.window_started_at
      end,
      request_count = case
        when limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then 1
        else limits.request_count + 1
      end
  where limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
    or limits.request_count < p_limit
  returning limits.request_count into updated_count;

  return found;
end;
$$;

revoke all on function public.consume_project_evidence_request_limit(text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_project_evidence_request_limit(text, text, integer, integer)
  to service_role;
