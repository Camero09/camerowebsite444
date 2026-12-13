-- ============================================================================
-- CAMERO — Esquema de base de datos, políticas RLS y Storage en Supabase
-- Ejecuta este script completo en el SQL Editor de tu proyecto en Supabase.
-- ============================================================================

-- Extensión para UUIDs (habilitada por defecto en Supabase)
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLA DE PERFILES (profiles)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 80),
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles (username);
create index if not exists idx_profiles_full_name on public.profiles (full_name);

-- ============================================================================
-- 2. TABLA DE PUBLICACIONES (posts)
-- ============================================================================
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text not null check (char_length(trim(caption)) between 1 and 500),
  location text not null default '' check (char_length(location) <= 100),
  category text not null default 'fotografia' check (category in ('fotografia', 'arquitectura', 'viajes')),
  image_url text not null check (char_length(trim(image_url)) > 0),
  image_path text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_posts_user_id on public.posts (user_id);
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_posts_category on public.posts (category);

-- ============================================================================
-- 3. TABLA DE ME GUSTA (post_likes)
-- ============================================================================
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index if not exists idx_post_likes_post_id on public.post_likes (post_id);
create index if not exists idx_post_likes_user_id on public.post_likes (user_id);

-- ============================================================================
-- 4. TABLA DE COMENTARIOS (comments)
-- ============================================================================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 300),
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_post_id on public.comments (post_id, created_at asc);

-- ============================================================================
-- 5. TABLA DE PUBLICACIONES GUARDADAS (bookmarks)
-- ============================================================================
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index if not exists idx_bookmarks_user_id on public.bookmarks (user_id);

-- ============================================================================
-- 6. TABLA DE SEGUIDORES (follows)
-- ============================================================================
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists idx_follows_follower_id on public.follows (follower_id);
create index if not exists idx_follows_following_id on public.follows (following_id);

-- ============================================================================
-- 7. TRIGGERS AUTOMÁTICOS (Perfil al registrarse + updated_at)
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  candidate_username text;
begin
  base_username := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)), '[^a-z0-9_]', '', 'g'));
  if char_length(base_username) < 3 then
    base_username := 'usuario_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  base_username := left(base_username, 20);
  candidate_username := base_username;

  if exists (select 1 from public.profiles where username = candidate_username) then
    candidate_username := left(base_username, 15) || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
  end if;

  insert into public.profiles (id, full_name, username, bio, avatar_url)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    candidate_username,
    '',
    ''
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;

-- PROFILES
drop policy if exists "Perfiles visibles para usuarios autenticados" on public.profiles;
create policy "Perfiles visibles para usuarios autenticados"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Usuarios crean su propio perfil" on public.profiles;
create policy "Usuarios crean su propio perfil"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Usuarios editan su propio perfil" on public.profiles;
create policy "Usuarios editan su propio perfil"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- POSTS
drop policy if exists "Publicaciones visibles para usuarios autenticados" on public.posts;
create policy "Publicaciones visibles para usuarios autenticados"
  on public.posts for select
  to authenticated
  using (true);

drop policy if exists "Usuarios crean sus propias publicaciones" on public.posts;
create policy "Usuarios crean sus propias publicaciones"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios eliminan sus propias publicaciones" on public.posts;
create policy "Usuarios eliminan sus propias publicaciones"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id);

-- POST LIKES
drop policy if exists "Likes visibles para usuarios autenticados" on public.post_likes;
create policy "Likes visibles para usuarios autenticados"
  on public.post_likes for select
  to authenticated
  using (true);

drop policy if exists "Usuarios dan like como ellos mismos" on public.post_likes;
create policy "Usuarios dan like como ellos mismos"
  on public.post_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios quitan su propio like" on public.post_likes;
create policy "Usuarios quitan su propio like"
  on public.post_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- COMMENTS
drop policy if exists "Comentarios visibles para usuarios autenticados" on public.comments;
create policy "Comentarios visibles para usuarios autenticados"
  on public.comments for select
  to authenticated
  using (true);

drop policy if exists "Usuarios comentan como ellos mismos" on public.comments;
create policy "Usuarios comentan como ellos mismos"
  on public.comments for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios eliminan sus propios comentarios" on public.comments;
create policy "Usuarios eliminan sus propios comentarios"
  on public.comments for delete
  to authenticated
  using (auth.uid() = user_id);

-- BOOKMARKS
drop policy if exists "Usuarios ven sus propios guardados" on public.bookmarks;
create policy "Usuarios ven sus propios guardados"
  on public.bookmarks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Usuarios guardan publicaciones" on public.bookmarks;
create policy "Usuarios guardan publicaciones"
  on public.bookmarks for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios quitan guardados propios" on public.bookmarks;
create policy "Usuarios quitan guardados propios"
  on public.bookmarks for delete
  to authenticated
  using (auth.uid() = user_id);

-- FOLLOWS
drop policy if exists "Relaciones de seguimiento visibles para autenticados" on public.follows;
create policy "Relaciones de seguimiento visibles para autenticados"
  on public.follows for select
  to authenticated
  using (true);

drop policy if exists "Usuarios siguen a otros perfiles" on public.follows;
create policy "Usuarios siguen a otros perfiles"
  on public.follows for insert
  to authenticated
  with check (auth.uid() = follower_id);

drop policy if exists "Usuarios dejan de seguir" on public.follows;
create policy "Usuarios dejan de seguir"
  on public.follows for delete
  to authenticated
  using (auth.uid() = follower_id);

-- ============================================================================
-- 9. BUCKETS DE STORAGE (post-images y avatars) + POLÍTICAS RLS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('post-images', 'post-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Políticas para post-images
drop policy if exists "Imágenes de publicaciones accesibles públicamente" on storage.objects;
create policy "Imágenes de publicaciones accesibles públicamente"
  on storage.objects for select
  to public
  using (bucket_id = 'post-images');

drop policy if exists "Usuarios suben imágenes en su propia carpeta de post-images" on storage.objects;
create policy "Usuarios suben imágenes en su propia carpeta de post-images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuarios eliminan sus propias imágenes de post-images" on storage.objects;
create policy "Usuarios eliminan sus propias imágenes de post-images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Políticas para avatars
drop policy if exists "Avatares accesibles públicamente" on storage.objects;
create policy "Avatares accesibles públicamente"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Usuarios suben su propio avatar" on storage.objects;
create policy "Usuarios suben su propio avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuarios actualizan su propio avatar" on storage.objects;
create policy "Usuarios actualizan su propio avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuarios eliminan su propio avatar" on storage.objects;
create policy "Usuarios eliminan su propio avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
