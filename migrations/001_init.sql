create table if not exists settings (
  owner text not null,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner, key)
);

create table if not exists notes (
  id uuid primary key,
  owner text not null,
  title text not null default '',
  body text not null default '',
  folder text,
  tags text[] not null default '{}',
  checklist jsonb not null default '[]'::jsonb,
  pinned boolean not null default false,
  archived boolean not null default false,
  attachments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_owner_idx on notes (owner, updated_at desc);

create table if not exists note_folders (
  id uuid primary key,
  owner text not null,
  name text not null,
  color text not null default '#22d3ee',
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key,
  owner text not null,
  title text not null,
  notes text not null default '',
  priority text not null default 'medium',
  due_at timestamptz,
  completed boolean not null default false,
  completed_at timestamptz,
  project_id uuid,
  parent_id uuid,
  recurrence jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_owner_idx on tasks (owner, completed, due_at);

create table if not exists reminders (
  id uuid primary key,
  owner text not null,
  title text not null,
  body text not null default '',
  due_at timestamptz not null,
  recurrence jsonb,
  snooze_until timestamptz,
  completed boolean not null default false,
  completed_at timestamptz,
  nag boolean not null default false,
  task_id uuid,
  event_id uuid,
  last_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists reminders_owner_due_idx on reminders (owner, due_at);

create table if not exists events (
  id uuid primary key,
  owner text not null,
  title text not null,
  description text not null default '',
  location text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  recurrence jsonb,
  kind text not null default 'event',
  color text not null default '#38bdf8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists events_owner_starts_idx on events (owner, starts_at);

create table if not exists alarms (
  id uuid primary key,
  owner text not null,
  label text not null default '',
  time_local text not null,
  days int[] not null default '{}',
  enabled boolean not null default true,
  sound text not null default 'pulse',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists projects (
  id uuid primary key,
  owner text not null,
  name text not null,
  description text not null default '',
  category text not null default 'personal',
  status text not null default 'active',
  progress int not null default 0,
  color text not null default '#22d3ee',
  linked jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ideas (
  id uuid primary key,
  owner text not null,
  title text not null,
  body text not null default '',
  category text not null default 'general',
  status text not null default 'new',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists lists (
  id uuid primary key,
  owner text not null,
  name text not null,
  kind text not null default 'checklist',
  reusable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists list_items (
  id uuid primary key,
  owner text not null,
  list_id uuid not null,
  text text not null,
  checked boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists list_items_list_idx on list_items (list_id, position);

create table if not exists world_clocks (
  id uuid primary key,
  owner text not null,
  city text not null,
  timezone text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key,
  owner text not null,
  title text not null,
  body text not null default '',
  kind text not null default 'info',
  read boolean not null default false,
  related jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists notifications_owner_idx on notifications (owner, created_at desc);

create table if not exists push_subscriptions (
  id uuid primary key,
  owner text not null,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists timers (
  id uuid primary key,
  owner text not null,
  name text not null default '',
  kind text not null default 'countdown',
  duration_ms bigint,
  remaining_ms bigint,
  elapsed_ms bigint not null default 0,
  running boolean not null default false,
  started_at timestamptz,
  laps jsonb not null default '[]'::jsonb,
  completed boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists quick_notes (
  id uuid primary key,
  owner text not null,
  body text not null default '',
  updated_at timestamptz not null default now()
);
