create table if not exists devices (
  id text primary key,
  owner_sub text not null,
  stage text not null default 'production',
  name text not null,
  note text not null default '',
  color text not null default '#1f6f8b',
  created_at timestamptz not null default now()
);

create index if not exists devices_owner_stage_idx
  on devices (owner_sub, stage, created_at desc);

create table if not exists points (
  id text primary key,
  device_id text not null references devices (id) on delete cascade,
  owner_sub text not null,
  stage text not null default 'production',
  lat double precision not null,
  lng double precision not null,
  recorded_at timestamptz not null,
  note text not null default '',
  source text not null default 'manual',
  created_at timestamptz not null default now()
);

create index if not exists points_device_time_idx
  on points (device_id, recorded_at asc);

create index if not exists points_owner_stage_idx
  on points (owner_sub, stage);
