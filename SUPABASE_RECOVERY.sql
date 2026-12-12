-- 備用碼跨裝置載入：在 Supabase SQL Editor 執行一次
create table if not exists public.recovery (
  code text primary key,
  user_id uuid,
  data jsonb,
  updated_at timestamptz default now()
);
alter table public.recovery enable row level security;
-- 不開放直接讀寫，一律透過下方函式（security definer）

create or replace function public.save_recovery(p_code text, p_user_id uuid, p_data jsonb)
returns void language plpgsql security definer as $$
begin
  insert into public.recovery(code, user_id, data, updated_at)
  values (p_code, p_user_id, p_data, now())
  on conflict (code) do update set user_id = excluded.user_id, data = excluded.data, updated_at = now();
end; $$;

create or replace function public.load_recovery(p_code text)
returns jsonb language sql security definer as $$
  select data from public.recovery where code = p_code;
$$;

create or replace function public.claim_profile(p_code text, p_new_id uuid)
returns void language plpgsql security definer as $$
declare old_id uuid;
begin
  select user_id into old_id from public.recovery where code = p_code;
  if old_id is not null and old_id <> p_new_id then
    delete from public.profiles where id = p_new_id;
    delete from public.saves where user_id = p_new_id;
    update public.profiles set id = p_new_id where id = old_id;
    update public.saves set user_id = p_new_id where user_id = old_id;
    update public.recovery set user_id = p_new_id where code = p_code;
  end if;
end; $$;

grant execute on function public.save_recovery(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.load_recovery(text) to anon, authenticated;
grant execute on function public.claim_profile(text, uuid) to anon, authenticated;

create or replace function public.delete_my_account()
returns void language plpgsql security definer as $$
begin
  delete from public.recovery where user_id = auth.uid();
  delete from public.saves where user_id = auth.uid();
  delete from public.profiles where id = auth.uid();
end; $$;
grant execute on function public.delete_my_account() to authenticated;

drop policy if exists "own profile delete" on public.profiles;
create policy "own profile delete" on public.profiles for delete using (auth.uid() = id);
drop policy if exists "own save delete" on public.saves;
create policy "own save delete" on public.saves for delete using (auth.uid() = user_id);

-- 全體彈幕公告
create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  text text not null,
  created_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
drop policy if exists "announcements readable" on public.announcements;
create policy "announcements readable" on public.announcements for select using (true);
create table if not exists public.admin_keys (key text primary key);
alter table public.admin_keys enable row level security;
create or replace function public.send_announcement(p_key text, p_text text)
returns void language plpgsql security definer as $$
begin
  if not exists (select 1 from public.admin_keys where key = p_key) then
    raise exception 'bad key';
  end if;
  insert into public.announcements (text) values (left(p_text, 60));
end; $$;
grant execute on function public.send_announcement(text, text) to anon, authenticated;
-- ↓ 把 YOUR_KEY_HERE 換成你自己的管理員金鑰再執行
insert into public.admin_keys (key) values ('YOUR_KEY_HERE') on conflict do nothing;
alter publication supabase_realtime add table public.announcements;

alter table public.profiles add column if not exists plays int;
alter table public.profiles add column if not exists win_rate numeric;

alter table public.profiles add column if not exists best_futures numeric;

alter table public.profiles add column if not exists gold_frame boolean;
