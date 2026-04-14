-- prompts: 프롬프트 프리셋 저장 (회원가입 없음 → anon 역할에 읽기/쓰기 허용)
create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  body text not null,
  updated_at timestamptz not null default now()
);

alter table public.prompts enable row level security;

-- anon/authenticated 모두 읽기/쓰기 허용 (단일 사용자 앱, 공유용)
drop policy if exists "prompts_select_all" on public.prompts;
create policy "prompts_select_all" on public.prompts
  for select using (true);

drop policy if exists "prompts_insert_all" on public.prompts;
create policy "prompts_insert_all" on public.prompts
  for insert with check (true);

drop policy if exists "prompts_update_all" on public.prompts;
create policy "prompts_update_all" on public.prompts
  for update using (true) with check (true);

-- 기본 'default' 슬롯을 비워두지 않도록 시드 (비어있으면 삽입)
insert into public.prompts (name, body)
select 'default', ''
where not exists (select 1 from public.prompts where name = 'default');
