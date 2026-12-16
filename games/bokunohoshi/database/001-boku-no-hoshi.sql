create table if not exists public.hoshi_charts (
  difficulty text primary key check (difficulty in ('easy','medium','hard')),
  chart jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.hoshi_charts enable row level security;
grant select on public.hoshi_charts to anon, authenticated;
grant insert, update, delete on public.hoshi_charts to authenticated;
drop policy if exists "Public can read published HOSHI charts" on public.hoshi_charts;
create policy "Public can read published HOSHI charts" on public.hoshi_charts for select to anon, authenticated using (is_published = true);
drop policy if exists "Nemawashi employees manage HOSHI charts" on public.hoshi_charts;
create policy "Nemawashi employees manage HOSHI charts" on public.hoshi_charts for all to authenticated using (public.oco_is_employee()) with check (public.oco_is_employee());

create table if not exists public.hoshi_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  score integer not null check (score >= 0),
  accuracy numeric(5,2) not null default 0 check (accuracy >= 0 and accuracy <= 100),
  max_combo integer not null default 0 check (max_combo >= 0),
  display_name text not null default 'プレイヤー',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, difficulty)
);
alter table public.hoshi_scores enable row level security;
grant select on public.hoshi_scores to anon, authenticated;
grant insert, update on public.hoshi_scores to authenticated;
drop policy if exists "Public can view HOSHI scores" on public.hoshi_scores;
create policy "Public can view HOSHI scores" on public.hoshi_scores for select to anon, authenticated using (true);
drop policy if exists "Players can submit their own HOSHI scores" on public.hoshi_scores;
create policy "Players can submit their own HOSHI scores" on public.hoshi_scores for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Players can update their own HOSHI scores" on public.hoshi_scores;
create policy "Players can update their own HOSHI scores" on public.hoshi_scores for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.hoshi_game_plays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  oco_track_id uuid not null default '1df9932f-4621-49ed-aaa2-78ec1dd6a55c'::uuid,
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  created_at timestamptz not null default now()
);
alter table public.hoshi_game_plays enable row level security;
grant insert on public.hoshi_game_plays to anon, authenticated;
drop policy if exists "Players can log HOSHI game plays" on public.hoshi_game_plays;
create policy "Players can log HOSHI game plays" on public.hoshi_game_plays for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());

insert into public.hoshi_charts (difficulty, chart, is_published)
values
 ('easy', jsonb_build_object('format','boku-no-hoshi-chart','version',1,'song',jsonb_build_object('title','HOSHI','artist','HOSHI','oco_track_id','1df9932f-4621-49ed-aaa2-78ec1dd6a55c'),'difficulty','easy','bpm',120,'offset',0,'lanes',4,'notes',jsonb_build_array()), true),
 ('medium', jsonb_build_object('format','boku-no-hoshi-chart','version',1,'song',jsonb_build_object('title','HOSHI','artist','HOSHI','oco_track_id','1df9932f-4621-49ed-aaa2-78ec1dd6a55c'),'difficulty','medium','bpm',120,'offset',0,'lanes',4,'notes',jsonb_build_array()), true),
 ('hard', jsonb_build_object('format','boku-no-hoshi-chart','version',1,'song',jsonb_build_object('title','HOSHI','artist','HOSHI','oco_track_id','1df9932f-4621-49ed-aaa2-78ec1dd6a55c'),'difficulty','hard','bpm',120,'offset',0,'lanes',4,'notes',jsonb_build_array()), true)
on conflict (difficulty) do nothing;
