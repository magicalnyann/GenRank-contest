-- ============================================================
-- 최애뺏기! 점수 랭킹
--
-- 스테이지 랭킹만 있던 것을 전체 랭킹까지 넓힌다.
-- 점수 규칙은 src/lib/game/score.ts 와 같다.
--
--   한 판의 점수 = 난이도 점수 + round(1000 × 남긴 대화 / 전체 대화)
--
-- 스테이지 데이터는 저장소의 src/data 가 원본이므로
-- 난이도 점수는 부르는 쪽이 넘겨준다.
-- ============================================================

-- ------------------------------------------------------------
-- 사용자마다 스테이지별 최고 점수 하나씩을 더해 순위를 매긴다.
-- 점수가 같으면 적은 대화 횟수 → 짧은 시간 → 먼저 달성한 순이다.
--
-- p_base_points 스테이지 번호 순서로 늘어놓은 난이도 점수
-- p_stage_id    한 스테이지만 볼 때의 번호. null 이면 전체
-- p_user_id     순위를 따로 알고 싶은 사용자 (없으면 null)
--
-- 시각은 밀리초 단위 epoch 로 돌려준다.
-- ------------------------------------------------------------
create or replace function public.ntr_score_ranking(
  p_base_points integer[],
  p_stage_id integer default null,
  p_limit integer default 20,
  p_user_id uuid default null
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with scored as (
    select g.user_id,
           g.stage_id::integer as stage_id,
           p_base_points[g.stage_id] as base_points,
           p_base_points[g.stage_id]
             + round(
                 1000.0 * greatest(0, g.max_turns - g.turns_used)
                 / greatest(1, g.max_turns)
               )::integer as score,
           g.turns_used::integer as turns_used,
           g.duration_ms::bigint as duration_ms,
           floor(extract(epoch from g.created_at) * 1000)::bigint as achieved_at
      from public.game_results g
     where g.outcome = 'success'
       and (p_stage_id is null or g.stage_id = p_stage_id)
  ),
  best as (
    select distinct on (s.user_id, s.stage_id) s.*
      from scored s
     order by s.user_id,
              s.stage_id,
              s.score desc,
              s.turns_used,
              s.duration_ms,
              s.achieved_at
  ),
  players as (
    select b.user_id,
           sum(b.score)::integer as score,
           count(*)::integer as cleared_count,
           sum(b.turns_used)::integer as turns_used,
           sum(b.duration_ms)::bigint as duration_ms,
           max(b.achieved_at) as achieved_at,
           (array_agg(b.stage_id order by b.base_points desc, b.stage_id desc))[1]
             as top_stage_id
      from best b
     group by b.user_id
  ),
  ranked as (
    select row_number() over (
             order by p.score desc,
                      p.turns_used,
                      p.duration_ms,
                      p.achieved_at,
                      p.user_id
           )::integer as rank,
           p.*
      from players p
  )
  select jsonb_build_object(
    'total_players', (select count(*) from ranked),
    'entries', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.rank)
        from ranked r
       where r.rank <= greatest(1, least(coalesce(p_limit, 20), 100))
    ), '[]'::jsonb),
    'me', (
      select to_jsonb(r)
        from ranked r
       where r.user_id = p_user_id
    )
  );
$$;

revoke execute on function
  public.ntr_score_ranking(integer[], integer, integer, uuid)
from public, anon, authenticated;

grant execute on function
  public.ntr_score_ranking(integer[], integer, integer, uuid)
to service_role;

-- 스테이지 랭킹만 돌려주던 예전 함수는 더 쓰지 않는다.
drop function if exists public.ntr_ranking(integer, integer);

-- PostgREST 가 바뀐 함수를 바로 인식하게 한다.
notify pgrst, 'reload schema';
