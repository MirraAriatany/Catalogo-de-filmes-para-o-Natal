
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),

  title text not null
    check (char_length(title) between 1 and 120),

  kind text not null default 'Filme'
    check (kind in ('Filme','Série')),

  year integer
    check (year is null or year between 1900 and 2100),

  synopsis text,
  genre text,

  platform text not null default 'A confirmar',

  rating numeric(2,1)
    check (rating is null or rating between 0 and 5),

  audio text,
  url text,

  created_at timestamptz not null default now()
);

alter table public.movies enable row level security;

-- Qualquer visitante pode consultar o catálogo.
create policy "Public can read movies"
on public.movies
for select
to anon, authenticated
using (true);

-- Qualquer visitante pode cadastrar novos títulos.
create policy "Public can add movies"
on public.movies
for insert
to anon, authenticated
with check (
  char_length(trim(title)) between 1 and 120
  and kind in ('Filme','Série')
  and (rating is null or rating between 0 and 5)
  and (url is null or url ~* '^https?://')
);
