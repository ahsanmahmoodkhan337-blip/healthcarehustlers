-- Healthcare Hustlers LMS — database schema
-- Paste this whole file into Supabase → SQL Editor → New query → Run.

create extension if not exists pgcrypto;

-- People ---------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null unique,
  phone text default '',
  role text not null default 'student' check (role in ('student','tutor','admin')),
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  created_at timestamptz not null default now()
);

-- Courses & batches ----------------------------------------------------
create table if not exists courses (
  id serial primary key,
  slug text not null unique,
  name text not null,
  price_pkr integer not null default 10000,
  recorded_folder_id text,
  last_synced_at timestamptz,
  sort integer not null default 0
);

create table if not exists batches (
  id serial primary key,
  course_id integer not null references courses(id) on delete cascade,
  name text not null,
  schedule text default '',
  drive_folder_id text,
  last_synced_at timestamptz,
  tutor_id uuid references profiles(id) on delete set null,
  meeting_link text,
  meeting_time text,
  meeting_title text,
  meeting_posted_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Orders (offline course purchases) -------------------------------------
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  user_id uuid not null references profiles(id) on delete cascade,
  total_pkr integer not null,
  method text not null,
  screenshot_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references profiles(id)
);

create table if not exists order_items (
  order_id uuid not null references orders(id) on delete cascade,
  course_id integer not null references courses(id),
  price_pkr integer not null,
  primary key (order_id, course_id)
);

-- Who can open what ------------------------------------------------------
create table if not exists enrollments (
  id serial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  course_id integer not null references courses(id) on delete cascade,
  batch_id integer references batches(id) on delete cascade,
  kind text not null check (kind in ('recorded','live')),
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  order_id uuid references orders(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists enrollments_unique on enrollments (user_id, course_id, kind, coalesce(batch_id, 0));

-- Videos synced from Google Drive ----------------------------------------
create table if not exists lessons (
  id serial primary key,
  course_id integer not null references courses(id) on delete cascade,
  batch_id integer references batches(id) on delete cascade,
  drive_file_id text not null unique,
  file_name text not null,
  title text not null,
  description text default '',
  position integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- Device lock: 1 computer + 1 phone per student --------------------------
create table if not exists devices (
  id serial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  device_id text not null,
  kind text not null check (kind in ('desktop','mobile')),
  user_agent text default '',
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  unique (user_id, kind)
);

-- Private Q&A ------------------------------------------------------------
create table if not exists questions (
  id serial primary key,
  student_id uuid not null references profiles(id) on delete cascade,
  course_id integer not null references courses(id) on delete cascade,
  batch_id integer references batches(id) on delete set null,
  body text not null,
  status text not null default 'open' check (status in ('open','answered')),
  created_at timestamptz not null default now()
);

create table if not exists question_messages (
  id serial primary key,
  question_id integer not null references questions(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- Homework ---------------------------------------------------------------
create table if not exists assignments (
  id serial primary key,
  batch_id integer not null references batches(id) on delete cascade,
  student_id uuid references profiles(id) on delete cascade, -- null = whole batch
  title text not null,
  details text default '',
  due_date date,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists submissions (
  id serial primary key,
  assignment_id integer not null references assignments(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  file_path text,
  note text default '',
  grade text,
  feedback text,
  submitted_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

-- Receipt numbers ---------------------------------------------------------
create sequence if not exists receipt_seq start 10001;
create or replace function next_receipt_no() returns text language sql as $$
  select 'HH-' || to_char(now(), 'YYMM') || '-' || nextval('receipt_seq')::text;
$$;

-- Lock everything down: the app only talks to the database from the server
-- with the service key, after checking who the user is.
alter table profiles enable row level security;
alter table courses enable row level security;
alter table batches enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table enrollments enable row level security;
alter table lessons enable row level security;
alter table devices enable row level security;
alter table questions enable row level security;
alter table question_messages enable row level security;
alter table assignments enable row level security;
alter table submissions enable row level security;

-- Private file storage for payment screenshots and homework uploads
insert into storage.buckets (id, name, public) values ('uploads', 'uploads', false)
on conflict (id) do nothing;

-- Your 6 courses ------------------------------------------------------------
insert into courses (slug, name, price_pkr, sort) values
  ('medical-billing', 'Medical Billing', 10000, 1),
  ('medical-coding', 'Medical Coding', 10000, 2),
  ('medical-scribing', 'Medical Scribing', 10000, 3),
  ('prior-authorization', 'Prior Authorization', 10000, 4),
  ('accounts-receivable', 'Accounts Receivable', 10000, 5),
  ('dental-billing', 'Dental Billing', 10000, 6)
on conflict (slug) do nothing;
