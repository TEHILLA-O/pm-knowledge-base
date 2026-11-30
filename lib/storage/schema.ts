export const MIGRATION_SQL = `
create table if not exists documents (
  id text primary key,
  filename text not null,
  title text not null,
  type text not null,
  project_slug text,
  tags jsonb not null default '[]'::jsonb,
  summary text not null,
  body text not null,
  source text not null,
  source_id text,
  provider text not null,
  created_at timestamptz not null,
  decisions jsonb not null default '[]'::jsonb,
  lessons jsonb not null default '[]'::jsonb
);

create unique index if not exists documents_source_idx
  on documents (source, source_id)
  where source_id is not null;

create table if not exists drafts (
  id text primary key,
  channel text not null,
  recipient text not null,
  subject text not null,
  body text not null,
  status text not null,
  document_id text,
  created_at timestamptz not null,
  sent_at timestamptz,
  detail text
);

create table if not exists audit_events (
  id text primary key,
  at timestamptz not null,
  action text not null,
  actor text not null,
  detail text,
  meta jsonb not null default '{}'::jsonb
);

create index if not exists audit_events_at_idx on audit_events (at desc);
`;
