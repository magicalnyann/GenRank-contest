-- ============================================================
-- 최애뺏기! 게임 서버 스키마
--
-- 이 테이블들은 Next.js 서버만 secret(service_role) 키로 읽고 쓴다.
-- 브라우저는 Supabase 에 직접 접속하지 않으므로 모든 테이블에 RLS 를 켜고
-- anon / authenticated 역할에는 정책도 권한도 주지 않는다.
--
-- 기획서의 테이블 중 여기에 없는 것:
--   stages, characters, taboo_definitions, ending_definitions
--     → 콘텐츠는 저장소의 src/data 가 유일한 원본이다. DB 에 복제하지 않는다.
--   genrank_snapshots
--     → 다음 마이그레이션(20261223150000_genrank.sql)에서 추가한다.
-- ============================================================

-- ------------------------------------------------------------
-- 익명 사용자
-- id 는 서버가 발급해 httpOnly 쿠키(ntr_uid)에 담는 값이다.
-- ------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

comment on table public.users is '회원가입 없이 플레이하는 익명 사용자';

-- ------------------------------------------------------------
-- 게임 세션 (한 판의 진행 상태)
-- state 는 게임 엔진(src/lib/game/gameEngine.ts)의 상태 그대로다.
-- version 은 저장할 때마다 1씩 늘며 동시 수정을 막는 데 쓴다.
-- ------------------------------------------------------------
create table if not exists public.game_sessions (
  id uuid primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  stage_id smallint not null check (stage_id between 1 and 7),
  status text not null check (
    status in ('playing', 'quiz', 'success', 'failure', 'specialEnding', 'abandoned')
  ),
  state jsonb not null,
  conversation jsonb not null,
  npc jsonb not null,
  ending_narration jsonb,
  quiz jsonb,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null,
  finished_at timestamptz
);

comment on table public.game_sessions is '게임 진행 상태. 대화 원문이 들어 있어 보관 기간이 지나면 지운다';

create index if not exists game_sessions_user_stage_idx
  on public.game_sessions (user_id, stage_id);

create index if not exists game_sessions_last_activity_idx
  on public.game_sessions (last_activity_at);

-- ------------------------------------------------------------
-- 턴별 대화와 판정 기록 (난이도와 프롬프트 조정용)
-- 세션과 함께 지워진다.
-- ------------------------------------------------------------
create table if not exists public.dialogue_logs (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  turn smallint not null,
  player_message text not null,
  npc_message text not null,
  emotion text not null,
  decision_type text not null,
  persuasion_grade text,
  taboo_id text,
  rebuttal_id text,
  quiz_trigger_id text,
  persuasion_before smallint not null,
  persuasion_after smallint not null,
  created_at timestamptz not null default now(),
  unique (session_id, turn)
);

comment on table public.dialogue_logs is '턴별 플레이어 발언, NPC 대사, AI 판정';

-- ------------------------------------------------------------
-- 끝난 판의 결과. 랭킹과 통계의 근거다.
-- 세션이 지워진 뒤에도 남아야 하므로 game_sessions 를 참조하지 않는다.
-- ------------------------------------------------------------
create table if not exists public.game_results (
  session_id uuid primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  stage_id smallint not null check (stage_id between 1 and 7),
  outcome text not null check (outcome in ('success', 'failure', 'special')),
  ending_id text not null,
  turns_used smallint not null,
  max_turns smallint not null,
  final_persuasion smallint not null,
  taboo_count smallint not null default 0,
  quiz_correct smallint,
  duration_ms integer not null,
  created_at timestamptz not null default now()
);

comment on table public.game_results is '서버가 판정한 게임 결과';

create index if not exists game_results_user_idx
  on public.game_results (user_id, stage_id);

create index if not exists game_results_ranking_idx
  on public.game_results (stage_id, turns_used, duration_ms)
  where outcome = 'success';

-- ------------------------------------------------------------
-- 사용자별 역린 도감
-- ------------------------------------------------------------
create table if not exists public.user_taboos (
  user_id uuid not null references public.users (id) on delete cascade,
  taboo_id text not null,
  stage_id smallint not null,
  first_session_id uuid references public.game_sessions (id) on delete set null,
  trigger_count integer not null default 1,
  discovered_at timestamptz not null default now(),
  last_triggered_at timestamptz not null default now(),
  primary key (user_id, taboo_id)
);

comment on table public.user_taboos is '사용자가 발견한 역린';

-- ------------------------------------------------------------
-- 사용자별 엔딩 도감
-- ------------------------------------------------------------
create table if not exists public.user_endings (
  user_id uuid not null references public.users (id) on delete cascade,
  ending_id text not null,
  stage_id smallint not null,
  ending_type text not null check (ending_type in ('success', 'failure', 'special')),
  first_session_id uuid references public.game_sessions (id) on delete set null,
  unlock_count integer not null default 1,
  unlocked_at timestamptz not null default now(),
  last_unlocked_at timestamptz not null default now(),
  primary key (user_id, ending_id)
);

comment on table public.user_endings is '사용자가 본 엔딩';

-- ------------------------------------------------------------
-- 사용량 한도 (하루 AI 요청 수, 사용자별 하루 판 수)
-- ------------------------------------------------------------
create table if not exists public.usage_counters (
  bucket text primary key,
  count integer not null,
  expires_at timestamptz not null
);

comment on table public.usage_counters is '기간별 사용량. bucket 에 날짜가 들어 있다';

-- ------------------------------------------------------------
-- 접근 제어
-- ------------------------------------------------------------
alter table public.users enable row level security;
alter table public.game_sessions enable row level security;
alter table public.dialogue_logs enable row level security;
alter table public.game_results enable row level security;
alter table public.user_taboos enable row level security;
alter table public.user_endings enable row level security;
alter table public.usage_counters enable row level security;

revoke all on table
  public.users,
  public.game_sessions,
  public.dialogue_logs,
  public.game_results,
  public.user_taboos,
  public.user_endings,
  public.usage_counters
from anon, authenticated;

grant select, insert, update, delete on table
  public.users,
  public.game_sessions,
  public.dialogue_logs,
  public.game_results,
  public.user_taboos,
  public.user_endings,
  public.usage_counters
to service_role;

-- ============================================================
-- 함수
-- 여러 테이블을 함께 고치는 일은 함수 하나로 묶어 한 트랜잭션에서 처리한다.
-- ============================================================

-- ------------------------------------------------------------
-- 판을 시작할 때: 사용자를 등록(또는 접속 시각 갱신)하고
-- 지금까지 발견한 역린과 이 스테이지의 이전 도전 횟수를 돌려준다.
-- ------------------------------------------------------------
create or replace function public.ntr_begin_player(
  p_user_id uuid,
  p_stage_id integer
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_taboo_ids jsonb;
  v_attempts integer;
begin
  insert into public.users (id)
  values (p_user_id)
  on conflict (id) do update set last_seen_at = now();

  select coalesce(jsonb_agg(t.taboo_id order by t.discovered_at), '[]'::jsonb)
    into v_taboo_ids
    from public.user_taboos t
   where t.user_id = p_user_id;

  select count(*)
    into v_attempts
    from public.game_sessions s
   where s.user_id = p_user_id
     and s.stage_id = p_stage_id;

  return jsonb_build_object(
    'discovered_taboo_ids', v_taboo_ids,
    'previous_attempts', v_attempts
  );
end;
$$;

-- ------------------------------------------------------------
-- 사용량을 p_amount 만큼 늘린다. 한도를 넘게 되면 늘리지 않고 false.
-- ------------------------------------------------------------
create or replace function public.ntr_take_quota(
  p_bucket text,
  p_limit integer,
  p_ttl_seconds integer,
  p_amount integer default 1
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if p_amount > p_limit then
    return false;
  end if;

  insert into public.usage_counters as c (bucket, count, expires_at)
  values (p_bucket, p_amount, now() + make_interval(secs => p_ttl_seconds))
  on conflict (bucket) do update
     set count = case
           when c.expires_at <= now() then p_amount
           else c.count + p_amount
         end,
         expires_at = case
           when c.expires_at <= now() then excluded.expires_at
           else c.expires_at
         end
   where c.expires_at <= now()
      or c.count + p_amount <= p_limit;

  return found;
end;
$$;

-- ------------------------------------------------------------
-- 세션 저장. version 이 p_expected_version 과 같을 때만 저장한다.
-- 다른 요청이 먼저 저장했다면 아무것도 바꾸지 않고 false 를 돌려준다.
--
-- p_turn     이번 턴의 대화 기록 (없으면 null)
-- p_taboo_id 이번에 발동한 역린 (없으면 null)
-- p_outcome  이번에 게임이 끝났을 때의 결과 (없으면 null)
-- ------------------------------------------------------------
create or replace function public.ntr_save_session(
  p_session jsonb,
  p_expected_version integer,
  p_turn jsonb default null,
  p_taboo_id text default null,
  p_outcome jsonb default null
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := (p_session ->> 'id')::uuid;
  v_user_id uuid;
  v_stage_id smallint;
begin
  update public.game_sessions s
     set status = p_session ->> 'status',
         state = p_session -> 'state',
         conversation = p_session -> 'conversation',
         npc = p_session -> 'npc',
         ending_narration = nullif(p_session -> 'ending_narration', 'null'::jsonb),
         quiz = nullif(p_session -> 'quiz', 'null'::jsonb),
         last_activity_at = (p_session ->> 'last_activity_at')::timestamptz,
         expires_at = (p_session ->> 'expires_at')::timestamptz,
         finished_at = (p_session ->> 'finished_at')::timestamptz,
         version = s.version + 1
   where s.id = v_id
     and s.version = p_expected_version
  returning s.user_id, s.stage_id into v_user_id, v_stage_id;

  if not found then
    return false;
  end if;

  if p_turn is not null and jsonb_typeof(p_turn) = 'object' then
    insert into public.dialogue_logs (
      session_id,
      turn,
      player_message,
      npc_message,
      emotion,
      decision_type,
      persuasion_grade,
      taboo_id,
      rebuttal_id,
      quiz_trigger_id,
      persuasion_before,
      persuasion_after
    )
    values (
      v_id,
      (p_turn ->> 'turn')::smallint,
      p_turn ->> 'player_message',
      p_turn ->> 'npc_message',
      p_turn ->> 'emotion',
      p_turn ->> 'decision_type',
      p_turn ->> 'persuasion_grade',
      p_turn ->> 'taboo_id',
      p_turn ->> 'rebuttal_id',
      p_turn ->> 'quiz_trigger_id',
      round((p_turn ->> 'persuasion_before')::numeric)::smallint,
      round((p_turn ->> 'persuasion_after')::numeric)::smallint
    )
    on conflict (session_id, turn) do nothing;
  end if;

  if p_taboo_id is not null then
    insert into public.user_taboos as t (user_id, taboo_id, stage_id, first_session_id)
    values (v_user_id, p_taboo_id, v_stage_id, v_id)
    on conflict (user_id, taboo_id) do update
       set trigger_count = t.trigger_count + 1,
           last_triggered_at = now();
  end if;

  if p_outcome is not null and jsonb_typeof(p_outcome) = 'object' then
    insert into public.game_results (
      session_id,
      user_id,
      stage_id,
      outcome,
      ending_id,
      turns_used,
      max_turns,
      final_persuasion,
      taboo_count,
      quiz_correct,
      duration_ms
    )
    values (
      v_id,
      v_user_id,
      v_stage_id,
      p_outcome ->> 'outcome',
      p_outcome ->> 'ending_id',
      (p_outcome ->> 'turns_used')::smallint,
      (p_outcome ->> 'max_turns')::smallint,
      round((p_outcome ->> 'final_persuasion')::numeric)::smallint,
      (p_outcome ->> 'taboo_count')::smallint,
      (p_outcome ->> 'quiz_correct')::smallint,
      (p_outcome ->> 'duration_ms')::integer
    )
    on conflict (session_id) do nothing;

    -- 같은 판의 결과가 두 번 들어와도 엔딩 횟수는 한 번만 센다.
    if found then
      insert into public.user_endings as e (user_id, ending_id, stage_id, ending_type, first_session_id)
      values (v_user_id, p_outcome ->> 'ending_id', v_stage_id, p_outcome ->> 'outcome', v_id)
      on conflict (user_id, ending_id) do update
         set unlock_count = e.unlock_count + 1,
             last_unlocked_at = now();
    end if;
  end if;

  return true;
end;
$$;

-- ------------------------------------------------------------
-- 사용자의 도감과 스테이지별 기록
-- 시각은 밀리초 단위 epoch 로 돌려준다.
-- ------------------------------------------------------------
create or replace function public.ntr_player_progress(p_user_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'taboos', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'id', t.taboo_id,
                 'stage_id', t.stage_id,
                 'first_session_id', t.first_session_id,
                 'count', t.trigger_count,
                 'first_at', floor(extract(epoch from t.discovered_at) * 1000)::bigint
               )
               order by t.discovered_at, t.taboo_id
             )
        from public.user_taboos t
       where t.user_id = p_user_id
    ), '[]'::jsonb),
    'endings', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'id', e.ending_id,
                 'stage_id', e.stage_id,
                 'first_session_id', e.first_session_id,
                 'count', e.unlock_count,
                 'first_at', floor(extract(epoch from e.unlocked_at) * 1000)::bigint
               )
               order by e.unlocked_at, e.ending_id
             )
        from public.user_endings e
       where e.user_id = p_user_id
    ), '[]'::jsonb),
    'stages', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'stage_id', r.stage_id,
                 'plays', r.plays,
                 'successes', r.successes,
                 'best_turns', r.best_turns
               )
               order by r.stage_id
             )
        from (
          select g.stage_id,
                 count(*) as plays,
                 count(*) filter (where g.outcome = 'success') as successes,
                 min(g.turns_used) filter (where g.outcome = 'success') as best_turns
            from public.game_results g
           where g.user_id = p_user_id
           group by g.stage_id
        ) r
    ), '[]'::jsonb)
  );
$$;

-- ------------------------------------------------------------
-- 스테이지 랭킹: 사용자마다 가장 좋은 성공 기록 하나,
-- 적은 대화 횟수 → 짧은 시간 → 먼저 달성한 순.
-- ------------------------------------------------------------
create or replace function public.ntr_ranking(
  p_stage_id integer,
  p_limit integer default 20
)
returns table (
  user_id uuid,
  turns_used integer,
  duration_ms integer,
  final_persuasion integer,
  achieved_at bigint
)
language sql
stable
set search_path = ''
as $$
  select best.user_id,
         best.turns_used::integer,
         best.duration_ms,
         best.final_persuasion::integer,
         floor(extract(epoch from best.created_at) * 1000)::bigint
    from (
      select distinct on (g.user_id)
             g.user_id,
             g.turns_used,
             g.duration_ms,
             g.final_persuasion,
             g.created_at
        from public.game_results g
       where g.stage_id = p_stage_id
         and g.outcome = 'success'
       order by g.user_id, g.turns_used, g.duration_ms, g.created_at
    ) best
   order by best.turns_used, best.duration_ms, best.created_at
   limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

-- ------------------------------------------------------------
-- 스테이지별 전체 통계
-- ------------------------------------------------------------
create or replace function public.ntr_stage_stats()
returns table (
  stage_id integer,
  plays bigint,
  successes bigint,
  failures bigint,
  specials bigint,
  average_success_turns numeric
)
language sql
stable
set search_path = ''
as $$
  select g.stage_id::integer,
         count(*),
         count(*) filter (where g.outcome = 'success'),
         count(*) filter (where g.outcome = 'failure'),
         count(*) filter (where g.outcome = 'special'),
         round(avg(g.turns_used) filter (where g.outcome = 'success'), 2)
    from public.game_results g
   group by g.stage_id
   order by g.stage_id;
$$;

-- ------------------------------------------------------------
-- 보관 기간이 지난 세션(대화 원문 포함)과 만료된 사용량 기록을 지운다.
-- 결과와 도감 기록은 남는다.
-- ------------------------------------------------------------
create or replace function public.ntr_purge(p_cutoff timestamptz)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_removed integer;
begin
  delete from public.game_sessions s
   where s.last_activity_at < p_cutoff;

  get diagnostics v_removed = row_count;

  delete from public.usage_counters c
   where c.expires_at < now();

  return v_removed;
end;
$$;

-- 함수는 기본적으로 누구나 실행할 수 있으므로 서버 역할에만 남긴다.
revoke execute on function
  public.ntr_begin_player(uuid, integer),
  public.ntr_take_quota(text, integer, integer, integer),
  public.ntr_save_session(jsonb, integer, jsonb, text, jsonb),
  public.ntr_player_progress(uuid),
  public.ntr_ranking(integer, integer),
  public.ntr_stage_stats(),
  public.ntr_purge(timestamptz)
from public, anon, authenticated;

grant execute on function
  public.ntr_begin_player(uuid, integer),
  public.ntr_take_quota(text, integer, integer, integer),
  public.ntr_save_session(jsonb, integer, jsonb, text, jsonb),
  public.ntr_player_progress(uuid),
  public.ntr_ranking(integer, integer),
  public.ntr_stage_stats(),
  public.ntr_purge(timestamptz)
to service_role;

-- PostgREST 가 새 테이블과 함수를 바로 인식하게 한다.
notify pgrst, 'reload schema';
