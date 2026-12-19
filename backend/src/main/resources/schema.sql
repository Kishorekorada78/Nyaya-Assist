create table if not exists accounts(
 id bigserial primary key, email varchar(254) unique not null, name varchar(100) not null,
 password_hash text not null, recovery_hash text not null, created_at timestamptz default now()
);
create table if not exists sessions(
 token_hash text primary key, owner bigint not null references accounts on delete cascade, expires timestamptz not null
);
create table if not exists chats(
 id uuid primary key, owner bigint not null references accounts on delete cascade, title varchar(160) not null,
 updated timestamptz default now()
);
create index if not exists owner_updated on chats(owner,updated desc);
create table if not exists messages(
 id bigserial primary key,chat uuid not null references chats on delete cascade,
 role text not null check(role in ('user','assistant')),content text not null
);
create index if not exists chat_messages on messages(chat,id);

alter table accounts add column if not exists role text not null default 'citizen'
 check (role in ('citizen','volunteer','admin'));
create table if not exists audit_log(
 id bigserial primary key, occurred timestamptz not null default now(),
 actor bigint not null, actor_role text not null, action text not null
);

alter table messages add column if not exists route text;
alter table messages add column if not exists language text;
