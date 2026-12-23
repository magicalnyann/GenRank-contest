-- 로컬 테스트 DB 를 Supabase 프로젝트와 비슷한 상태로 만든다.
-- (Supabase 에는 아래 역할과 기본 권한이 이미 들어 있다)

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator login noinherit password 'authenticator';

grant anon, authenticated, service_role to authenticator;

grant usage on schema public to anon, authenticated, service_role;

-- Supabase 는 public 스키마에 새로 만든 객체를 세 역할 모두에게 열어 둔다.
-- 마이그레이션이 이 권한을 제대로 거둬들이는지 확인하려고 똑같이 설정한다.
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;

alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;

alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
