create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  role text not null default 'member' check (role in ('member','publisher','admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_publisher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('publisher','admin')
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role='admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,name,role)
  values (new.id, coalesce(new.raw_user_meta_data->>'name',''), 'member')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles(id,name,role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'name',''),
  case
    when lower(u.email)=lower('celso.the@gmail.com') then 'admin'
    else 'member'
  end
from auth.users u
on conflict (id) do update
set
  name=excluded.name,
  role=public.profiles.role;

update public.profiles
set role='admin'
where id in (
  select id from auth.users
  where lower(email)=lower('celso.the@gmail.com')
);

drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles
for select to authenticated using (id = auth.uid());

drop policy if exists "profiles_admin_read" on public.profiles;
create policy "profiles_admin_read" on public.profiles
for select to authenticated using (
  public.is_admin()
);

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
for update to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.materiais (
  id text primary key,
  title text not null,
  content text not null default '',
  type text not null default 'Material',
  discipline text not null default '',
  subject text not null default '',
  block text not null default '',
  reference text not null default '',
  file_name text,
  file_path text,
  file_type text,
  file_size bigint not null default 0,
  published_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);

alter table public.materiais
  add column if not exists category text not null default '',
  add column if not exists description text not null default '',
  add column if not exists display_order integer not null default 0,
  add column if not exists status text not null default 'published',
  add column if not exists updated_at timestamptz not null default now();

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname='materiais_status_check' and conrelid='public.materiais'::regclass
  ) then
    alter table public.materiais
      add constraint materiais_status_check check (status in ('published','archived'));
  end if;
end $$;

create table if not exists public.materiais_historico (
  id bigint generated always as identity primary key,
  material_id text not null,
  action text not null check (action in ('create','update','replace','delete')),
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now(),
  before_data jsonb,
  after_data jsonb
);

alter table public.materiais_historico enable row level security;

drop policy if exists "materiais_history_admin" on public.materiais_historico;
create policy "materiais_history_admin" on public.materiais_historico
for select to authenticated using (public.is_admin());

create or replace function public.registrar_historico_material()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  acao text;
begin
  acao := case
    when tg_op='INSERT' then 'create'
    when tg_op='DELETE' then 'delete'
    else 'update'
  end;
  insert into public.materiais_historico(
    material_id,action,changed_by,before_data,after_data
  ) values (
    coalesce(old.id,new.id),
    acao,
    auth.uid(),
    case when tg_op='DELETE' or tg_op='UPDATE' then to_jsonb(old) else null end,
    case when tg_op='INSERT' or tg_op='UPDATE' then to_jsonb(new) else null end
  );
  return coalesce(new,old);
end;
$$;

drop trigger if exists materiais_historico_trigger on public.materiais;
create trigger materiais_historico_trigger
after insert or update or delete on public.materiais
for each row execute function public.registrar_historico_material();

do $$
begin
  if to_regclass('public.materials') is not null then
    insert into public.materiais (
      id,title,content,type,discipline,subject,block,reference,
      file_name,file_path,file_type,file_size,published_at,created_by
    )
    select
      id,title,content,type,discipline,subject,block,reference,
      file_name,file_path,file_type,file_size,published_at,created_by
    from public.materials
    on conflict (id) do update set
      title=excluded.title,
      content=excluded.content,
      type=excluded.type,
      discipline=excluded.discipline,
      subject=excluded.subject,
      block=excluded.block,
      reference=excluded.reference,
      file_name=excluded.file_name,
      file_path=excluded.file_path,
      file_type=excluded.file_type,
      file_size=excluded.file_size,
      published_at=excluded.published_at,
      created_by=excluded.created_by;
  end if;
end;
$$;

alter table public.materiais enable row level security;

drop policy if exists "materiais_read_authorized" on public.materiais;
create policy "materiais_read_authorized" on public.materiais
for select to authenticated using (auth.uid() is not null);

drop policy if exists "materiais_write_publishers" on public.materiais;
create policy "materiais_write_publishers" on public.materiais
for insert to authenticated with check (public.is_publisher());

drop policy if exists "materiais_update_publishers" on public.materiais;
create policy "materiais_update_publishers" on public.materiais
for update to authenticated using (public.is_publisher()) with check (public.is_publisher());

drop policy if exists "materiais_delete_publishers" on public.materiais;
create policy "materiais_delete_publishers" on public.materiais
for delete to authenticated using (public.is_publisher());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'materiais','materiais',false,104857600,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip','application/vnd.rar',
    'image/jpeg','image/png','image/gif','image/webp',
    'video/mp4','video/webm','video/quicktime','video/x-msvideo',
    'text/plain','text/markdown'
  ]
)
on conflict (id) do update set
  public=false,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "materiais_files_read_authorized" on storage.objects;
create policy "materiais_files_read_authorized"
on storage.objects for select to authenticated
using (bucket_id='materiais');

drop policy if exists "materiais_files_insert_publishers" on storage.objects;
create policy "materiais_files_insert_publishers"
on storage.objects for insert to authenticated
with check (bucket_id='materiais' and public.is_publisher());

drop policy if exists "materiais_files_update_publishers" on storage.objects;
create policy "materiais_files_update_publishers"
on storage.objects for update to authenticated
using (bucket_id='materiais' and public.is_publisher())
with check (bucket_id='materiais' and public.is_publisher());

drop policy if exists "materiais_files_delete_publishers" on storage.objects;
create policy "materiais_files_delete_publishers"
on storage.objects for delete to authenticated
using (bucket_id='materiais' and public.is_publisher());

notify pgrst, 'reload schema';
