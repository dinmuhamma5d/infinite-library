module.exports = `
    create table if not exists users (id serial primary key, email text unique not null, name text not null, pass text not null, created timestamptz default now());
    alter table users add column if not exists consent_version text;
    alter table users add column if not exists consent_at timestamptz;
    alter table users add column if not exists neon_version text;
    alter table users add column if not exists neon_at timestamptz;
    create table if not exists sessions (token text primary key, user_id int not null references users(id) on delete cascade, expires timestamptz not null);
    create table if not exists docs (user_id int not null references users(id) on delete cascade, doc_id text not null, data jsonb not null, updated_at timestamptz default now(), primary key (user_id, doc_id));
    create index if not exists sessions_user on sessions(user_id);`;
