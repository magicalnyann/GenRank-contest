-- ============================================================
-- 최애뺏기! 숨은 엔딩
--
-- 캐릭터마다 하나씩 있는 히든 엔딩과 주인공 엔딩을 함께 기록한다.
-- 조건은 src/lib/server/secretEndings.ts 에만 있다.
-- 여기서는 판정에 필요한 기록을 모아 주고, 열린 엔딩을 저장하기만 한다.
-- ============================================================

-- ------------------------------------------------------------
-- 엔딩 도감에 히든 엔딩(hidden)과 주인공 엔딩(player)도 담는다.
-- ------------------------------------------------------------
alter table public.user_endings
  drop constraint if exists user_endings_ending_type_check;

alter table public.user_endings
  add constraint user_endings_ending_type_check
  check (ending_type in ('success', 'failure', 'special', 'hidden', 'player'));

-- ------------------------------------------------------------
-- 숨은 엔딩의 조건이 되는 행동을 몇 번 했는지
-- ------------------------------------------------------------
create table if not exists public.user_actions (
  user_id uuid not null references public.users (id) on delete cascade,
  action text not null check (action in ('catView', 'stadiumClick')),
  count integer not null default 1,
  last_at timestamptz not null default now(),
  primary key (user_id, action)
);

comment on table public.user_actions is '숨은 엔딩의 조건이 되는 행동의 횟수';

alter table public.user_actions enable row level security;

revoke all on table public.user_actions from anon, authenticated;

grant select, insert, update, delete on table public.user_actions to service_role;

-- ------------------------------------------------------------
-- 행동을 한 번 센다.
-- ------------------------------------------------------------
create or replace function public.ntr_count_action(
  p_user_id uuid,
  p_action text
)
returns void
language sql
set search_path = ''
as $$
  insert into public.user_actions as a (user_id, action)
  values (p_user_id, p_action)
  on conflict (user_id, action) do update
     set count = a.count + 1,
         last_at = now();
$$;

-- ------------------------------------------------------------
-- 숨은 엔딩을 판정하는 데 쓰는 기록
-- wins 는 이 스테이지에서 설득에 성공한 판들이다.
-- 시각은 밀리초 단위 epoch 로 돌려준다.
-- ------------------------------------------------------------
create or replace function public.ntr_ending_facts(
  p_user_id uuid,
  p_stage_id integer
)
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
                 'count', t.trigger_count,
                 'first_at', floor(extract(epoch from t.discovered_at) * 1000)::bigint
               )
             )
        from public.user_taboos t
       where t.user_id = p_user_id
    ), '[]'::jsonb),
    'ending_ids', coalesce((
      select jsonb_agg(e.ending_id)
        from public.user_endings e
       where e.user_id = p_user_id
    ), '[]'::jsonb),
    'wins', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'taboo_count', g.taboo_count,
                 'at', floor(extract(epoch from g.created_at) * 1000)::bigint
               )
             )
        from public.game_results g
       where g.user_id = p_user_id
         and g.stage_id = p_stage_id
         and g.outcome = 'success'
    ), '[]'::jsonb),
    'actions', coalesce((
      select jsonb_object_agg(a.action, a.count)
        from public.user_actions a
       where a.user_id = p_user_id
    ), '{}'::jsonb)
  );
$$;

-- ------------------------------------------------------------
-- 세션 저장 (20261223120000_game_tables.sql 의 함수를 바꾼다)
-- p_outcome 의 secret_endings 에 담긴 숨은 엔딩도 도감에 함께 기록한다.
--   [{ "ending_id": "stage06_hidden", "ending_type": "hidden" }, ...]
-- 나머지 동작은 그대로다.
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
      select v_user_id, x.ending_id, v_stage_id, x.ending_type, v_id
        from (
          select p_outcome ->> 'ending_id' as ending_id,
                 p_outcome ->> 'outcome' as ending_type
          union all
          select s ->> 'ending_id',
                 s ->> 'ending_type'
            from jsonb_array_elements(
                   coalesce(p_outcome -> 'secret_endings', '[]'::jsonb)
                 ) s
        ) x
      on conflict (user_id, ending_id) do update
         set unlock_count = e.unlock_count + 1,
             last_unlocked_at = now();
    end if;
  end if;

  return true;
end;
$$;

-- 함수는 기본적으로 누구나 실행할 수 있으므로 서버 역할에만 남긴다.
revoke execute on function
  public.ntr_count_action(uuid, text),
  public.ntr_ending_facts(uuid, integer),
  public.ntr_save_session(jsonb, integer, jsonb, text, jsonb)
from public, anon, authenticated;

grant execute on function
  public.ntr_count_action(uuid, text),
  public.ntr_ending_facts(uuid, integer),
  public.ntr_save_session(jsonb, integer, jsonb, text, jsonb)
to service_role;

-- PostgREST 가 새 테이블과 함수를 바로 인식하게 한다.
notify pgrst, 'reload schema';
