-- Existing installations: replace the original normal tier with medium.
alter table public.hoshi_charts drop constraint if exists hoshi_charts_difficulty_check;
alter table public.hoshi_scores drop constraint if exists hoshi_scores_difficulty_check;
alter table public.hoshi_game_plays drop constraint if exists hoshi_game_plays_difficulty_check;

update public.hoshi_charts
set difficulty = 'medium',
    chart = jsonb_set(chart, '{difficulty}', '"medium"'::jsonb)
where difficulty = 'normal';

update public.hoshi_scores set difficulty = 'medium' where difficulty = 'normal';
update public.hoshi_game_plays set difficulty = 'medium' where difficulty = 'normal';

alter table public.hoshi_charts
  add constraint hoshi_charts_difficulty_check check (difficulty in ('easy','medium','hard'));
alter table public.hoshi_scores
  add constraint hoshi_scores_difficulty_check check (difficulty in ('easy','medium','hard'));
alter table public.hoshi_game_plays
  add constraint hoshi_game_plays_difficulty_check check (difficulty in ('easy','medium','hard'));
