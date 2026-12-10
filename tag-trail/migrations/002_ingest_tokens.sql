create table if not exists ingest_tokens (
  id text primary key,
  owner_sub text not null,
  stage text not null default 'production',
  label text not null default '',
  token_hash text not null unique,
  token_prefix text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists ingest_tokens_owner_stage_idx
  on ingest_tokens (owner_sub, stage, created_at desc);

create table if not exists ingest_rate (
  token_id text primary key references ingest_tokens (id) on delete cascade,
  window_started_at timestamptz not null,
  hit_count integer not null default 0
);
