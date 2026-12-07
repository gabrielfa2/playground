create table users (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  name       text,
  metadata   jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table posts (
  id        bigserial primary key,
  user_id   uuid not null references users(id) on delete cascade,
  title     text not null,
  body      text,
  tags      text[] not null default '{}',
  published boolean not null default false
);

insert into users (email, name, metadata) values
  ('ana@example.com',  'Ana',  '{"plan":"pro"}'),
  ('bruno@example.com','Bruno','{"plan":"free"}');

insert into posts (user_id, title, body, tags, published)
select id, 'Primeiro post de ' || name, 'Olá!', array['intro'], true from users;
