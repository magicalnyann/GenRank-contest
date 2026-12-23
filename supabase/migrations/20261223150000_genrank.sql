-- ============================================================
-- 최애뺏기! GenRank 연동
--
-- GenRank.com API 에서 읽어 온 스테이지별 데이터를 주 단위로 보관한다.
-- 한 번 읽은 주간의 숫자는 바뀌지 않으므로 화면과 NPC 는 이 테이블에서 읽고,
-- GenRank 는 새 주간이 나왔을 때만 다시 부른다.
--
-- 다른 테이블과 같이 Next.js 서버만 secret(service_role) 키로 읽고 쓴다.
-- ============================================================

-- ------------------------------------------------------------
-- 스테이지별 GenRank 스냅샷
-- data 는 src/lib/genrank/types.ts 의 GenRankStageSnapshot 그대로다.
-- week_start 는 측정 기준 주를 시작하는 일요일(한국 시간)이다.
-- ------------------------------------------------------------
create table if not exists public.genrank_snapshots (
  stage_id smallint not null check (stage_id between 1 and 7),
  week_start date not null,
  data jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (stage_id, week_start)
);

comment on table public.genrank_snapshots is 'GenRank.com 에서 읽어 온 스테이지별 주간 데이터';

-- ------------------------------------------------------------
-- 판을 시작할 때 고정한 GenRank 데이터.
-- 판이 진행되는 동안 새 주간이 나와도 그 판의 기준은 바뀌지 않는다.
-- ------------------------------------------------------------
alter table public.game_sessions
  add column if not exists genrank jsonb;

comment on column public.game_sessions.genrank is '이 판에 쓴 GenRank 스냅샷. 받아 둔 데이터가 없었으면 null';

-- ------------------------------------------------------------
-- 접근 제어
-- ------------------------------------------------------------
alter table public.genrank_snapshots enable row level security;

revoke all on table public.genrank_snapshots from anon, authenticated;

grant select, insert, update, delete on table public.genrank_snapshots
to service_role;

-- ------------------------------------------------------------
-- 스테이지마다 가장 최근 주의 스냅샷 하나씩
-- ------------------------------------------------------------
create or replace function public.ntr_genrank_latest()
returns setof public.genrank_snapshots
language sql
stable
set search_path = ''
as $$
  select distinct on (g.stage_id) g.*
    from public.genrank_snapshots g
   order by g.stage_id, g.week_start desc;
$$;

revoke execute on function public.ntr_genrank_latest()
from public, anon, authenticated;

grant execute on function public.ntr_genrank_latest()
to service_role;

-- PostgREST 가 새 테이블과 함수를 바로 인식하게 한다.
notify pgrst, 'reload schema';
