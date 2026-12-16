-- ============================================================
-- СУПАБАЗА: Таблицы и тестовые данные для VideoХаба
-- ============================================================

-- 1. Таблица пользователей (создаем первую!)
create table if not exists public.users (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  username text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Таблица видео (ссылка на auth.users через author_id)
create table if not exists public.videos (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  author_id uuid references auth.users(id) on delete cascade,
  status text not null default 'published' check (status in ('published', 'hidden', 'deleted')),
  comments_enabled boolean default true,
  views integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Таблица действий (логи)
create table if not exists public.user_actions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  action_type text not null check (action_type in ('login', 'logout', 'video_upload', 'like', 'comment')),
  description text not null,
  video_id uuid references public.videos(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 4. Вставка тестовых пользователей
insert into public.users (email, username, role, created_at) values 
('admin@video.local', 'Admin', 'admin', now()),
('user@video.local', 'TestUser', 'user', now());

-- 5. Вставка тестовых действий (ссылаемся на только что добавленных пользователей)
insert into public.user_actions (user_id, action_type, description, created_at) values 
(
  (select id from public.users where username = 'Admin'), 
  'login', 
  'Вход в систему', 
  now()
),
(
  (select id from public.users where username = 'Admin'), 
  'logout', 
  'Выход из аккаунта', 
  now()
);

-- 6. Вставка тестовых видео (опционально, для полноты картины)
insert into public.videos (title, description, author_id, status, comments_enabled, views, created_at) values 
('Big Buck Bunny — классика анимации', 'Короткометражный анимационный фильм', 
 (select id from public.users where username = 'Admin'), 'published', true, 1284, now()),
('Elephants Dream — первый открытый фильм', 'Экспериментальный анимационный фильм', 
 (select id from public.users where username = 'Admin'), 'published', true, 742, now());