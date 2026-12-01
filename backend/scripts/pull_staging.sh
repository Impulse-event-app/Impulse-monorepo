#!/usr/bin/env bash
# Copy the staging database (public schema: tables, data, alembic_version)
# into a local Postgres, so the backend can run against real staging data
# without touching staging.
#
#   backend/scripts/pull_staging.sh            # → postgresql://localhost:5432/impulse_staging
#   LOCAL_DB=other_name backend/scripts/pull_staging.sh
#
# Source: STAGING_DATABASE_URL, else DATABASE_URL from backend/.env.local.
# Needs Postgres 17 client tools (staging runs 17): brew install postgresql@17,
# and a local server: brew services start postgresql@17.
#
# Supabase's auth schema isn't copied. public.users has a foreign key to
# auth.users, so a stub auth.users(id, email) is filled from staging, plus the
# Supabase roles and auth.uid() that policies may name. Read-only on staging.
set -euo pipefail

cd "$(dirname "$0")/.."
PG_BIN="${PG_BIN:-/opt/homebrew/opt/postgresql@17/bin}"
LOCAL_DB="${LOCAL_DB:-impulse_staging}"
LOCAL_HOST="${LOCAL_HOST:-localhost}"
LOCAL_PORT="${LOCAL_PORT:-5432}"

SRC="${STAGING_DATABASE_URL:-}"
if [[ -z "$SRC" && -f .env.local ]]; then
  SRC="$(grep -E '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2-)"
fi
[[ -n "$SRC" ]] || { echo "No STAGING_DATABASE_URL and no DATABASE_URL in backend/.env.local" >&2; exit 1; }
SRC="${SRC/postgresql+psycopg:/postgresql:}"

# Only ever the staging project, never production.
STAGING_REF="pdcevxkvgtptjczzsmkh"
[[ "$SRC" == *"$STAGING_REF"* ]] || { echo "Refusing: the source isn't the staging project ($STAGING_REF)" >&2; exit 1; }
[[ "$LOCAL_HOST" == "localhost" || "$LOCAL_HOST" == "127.0.0.1" ]] || { echo "Refusing: target must be local" >&2; exit 1; }

LOCAL=(-h "$LOCAL_HOST" -p "$LOCAL_PORT")
TMP="$(mktemp -d -t impulse_staging)"
DUMP="$TMP/dump.sql"
trap 'rm -rf "$TMP"' EXIT

echo "Dumping staging public schema…"
"$PG_BIN/pg_dump" "$SRC" --schema=public --no-owner --no-privileges --format=plain --file="$DUMP"

echo "Recreating local database ${LOCAL_DB}…"
"$PG_BIN/dropdb" "${LOCAL[@]}" --if-exists --force "$LOCAL_DB"
"$PG_BIN/createdb" "${LOCAL[@]}" "$LOCAL_DB"

"$PG_BIN/psql" "${LOCAL[@]}" -d "$LOCAL_DB" -v ON_ERROR_STOP=1 -q <<'SQL'
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $f$ select null::uuid $f$;
create function auth.role() returns text language sql stable as $f$ select null::text $f$;
-- The dump recreates public itself.
drop schema public cascade;
SQL

echo "Copying auth.users ids…"
"$PG_BIN/psql" "$SRC" -v ON_ERROR_STOP=1 -qAt -c "\copy (select id, email from auth.users) to stdout" \
  | "$PG_BIN/psql" "${LOCAL[@]}" -d "$LOCAL_DB" -v ON_ERROR_STOP=1 -q -c "\copy auth.users (id, email) from stdin"

echo "Restoring…"
"$PG_BIN/psql" "${LOCAL[@]}" -d "$LOCAL_DB" -v ON_ERROR_STOP=1 -q -f "$DUMP" >/dev/null

"$PG_BIN/psql" "${LOCAL[@]}" -d "$LOCAL_DB" -Atc \
  "select 'alembic ' || version_num from alembic_version;
   select 'users ' || count(*) from public.users;
   select 'venues ' || count(*) from public.venues;
   select 'deals ' || count(*) from public.deals;
   select 'bookings ' || count(*) from public.bookings;"
echo
echo "Done. Point the backend at it with:"
echo "  DATABASE_URL=postgresql+psycopg://$(whoami)@$LOCAL_HOST:$LOCAL_PORT/$LOCAL_DB"
