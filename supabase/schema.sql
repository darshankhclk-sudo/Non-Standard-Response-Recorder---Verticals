create table if not exists public.form_config (
  id text primary key,
  conditions jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.form_config enable row level security;
-- No public policies. Vercel accesses this table server-side using the service role key.
