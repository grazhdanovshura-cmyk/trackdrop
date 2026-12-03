-- Выполнить один раз в Supabase → SQL Editor → New query.
-- Таблица закрыта от публичного доступа. Чтение/запись выполняют только Netlify Functions
-- с помощью SUPABASE_SERVICE_ROLE_KEY, который нельзя помещать в браузер.

create table if not exists public.track_requests (
  id bigint generated always as identity primary key,
  song_title text not null,
  artist text not null,
  nickname text,
  comment text,
  status text not null default 'Новая'
    check (status in ('Новая', 'Одобрена', 'Отклонена', 'В плейлисте')),
  created_at timestamptz not null default now()
);

alter table public.track_requests enable row level security;

-- Не создаём публичные политики. anon/authenticated не получают доступ к таблице.
revoke all on table public.track_requests from anon, authenticated;
grant all on table public.track_requests to service_role;
