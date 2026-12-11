-- 《啾吉股海人生》雲端帳號與排行榜設定
-- 用法：Supabase 專案 → SQL Editor → 貼上整份執行

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  avatar text default '🐰',
  capital bigint not null default 1000000,
  best bigint not null default 1000000,
  xp int not null default 0,
  is_guest boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles readable by all" on public.profiles;
create policy "profiles readable by all" on public.profiles
  for select using (true);

drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update using (auth.uid() = id);

create index if not exists profiles_capital_idx on public.profiles (capital desc);

-- 補上 API 角色權限（新版 publishable key 需要）
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
