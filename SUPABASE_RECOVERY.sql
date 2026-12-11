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
