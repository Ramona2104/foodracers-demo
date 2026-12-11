-- =====================================================================
-- UNA VINTA – CHIUDIAMO LA PARTITA
-- Schema Supabase per la classifica live tra le università di Milano.
--
-- Come si usa: Supabase → SQL Editor → New query → incolla tutto → Run.
-- Lo script si può rieseguire: aggiorna tabelle, view e policy senza
-- cancellare le donazioni già registrate.
--
-- Nessun dato personale: una donazione è solo ateneo + importo + ora.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABELLE
-- ---------------------------------------------------------------------

create table if not exists public.universities (
  id               smallint generated always as identity primary key,
  slug             text    not null unique check (slug ~ '^[a-z0-9-]+$'),
  name             text    not null,
  students         integer not null check (students > 0),
  goal_eur         integer not null check (goal_eur > 0),   -- obiettivo in euro GIÀ moltiplicati ×3
  logo_url         text,
  seed_donated_eur integer not null default 0 check (seed_donated_eur >= 0), -- raccolta iniziale illustrativa (prima del ×3)
  sort_order       smallint not null default 0
);

comment on table public.universities is 'Atenei in gara. goal_eur = studenti × 3 € (1 € a studente, triplicato dalla Gates Foundation).';
comment on column public.universities.seed_donated_eur is 'Raccolta di partenza ILLUSTRATIVA per il prototipo, in euro donati (prima del ×3).';

create table if not exists public.donations (
  id            uuid        primary key default gen_random_uuid(),
  university_id smallint    not null references public.universities(id),
  amount_eur    integer     not null check (amount_eur between 1 and 10),
  created_at    timestamptz not null default now()
);

comment on table public.donations is 'Donazioni (simulate nel prototipo). Nessun dato personale.';

create index if not exists donations_created_at_idx    on public.donations (created_at desc);
create index if not exists donations_university_id_idx on public.donations (university_id);

-- ---------------------------------------------------------------------
-- 2. VIEW AGGREGATE
--    Moltiplicatore Gates Foundation: ×3 (1 € donato + 2 € aggiunti).
--    Costo indicativo di una dose: 0,60 € (illustrativo).
--    Se cambi questi valori, cambiali anche in src/config.js.
-- ---------------------------------------------------------------------

create or replace view public.university_totals
with (security_invoker = true) as
select
  u.id,
  u.slug,
  u.name,
  u.students,
  u.goal_eur,
  u.logo_url,
  u.sort_order,
  (u.seed_donated_eur + coalesce(sum(d.amount_eur), 0))::integer                     as donated_eur,
  ((u.seed_donated_eur + coalesce(sum(d.amount_eur), 0)) * 3)::integer               as total_eur,
  round(100.0 * (u.seed_donated_eur + coalesce(sum(d.amount_eur), 0)) * 3 / u.goal_eur, 2) as pct_goal,
  count(d.id)::integer                                                              as donations_count
from public.universities u
left join public.donations d on d.university_id = u.id
group by u.id;

create or replace view public.milano_totals
with (security_invoker = true) as
select
  sum(donated_eur)::integer                          as donated_eur,
  sum(total_eur)::integer                            as total_eur,
  sum(goal_eur)::integer                             as goal_eur,
  round(100.0 * sum(total_eur) / sum(goal_eur), 2)   as pct_goal,
  floor(sum(total_eur) / 0.60)::integer              as doses_funded,
  floor(sum(goal_eur) / 0.60)::integer               as doses_goal
from public.university_totals;

-- ---------------------------------------------------------------------
-- 3. SICUREZZA: Row Level Security + permessi minimi
--    Utenti anonimi (chiave anon/publishable):
--      ✔ leggono atenei, totali aggregati e le donazioni (solo ateneo,
--        importo, ora: servono al feed e a Supabase Realtime)
--      ✔ inseriscono donazioni da 1 a 10 €
--      ✘ non possono modificare né cancellare nulla
--      ✘ non possono scegliere la data (created_at è sempre now())
-- ---------------------------------------------------------------------

alter table public.universities enable row level security;
alter table public.donations    enable row level security;

revoke all on public.universities, public.donations, public.university_totals, public.milano_totals
  from anon, authenticated;

grant select on public.universities, public.donations, public.university_totals, public.milano_totals
  to anon, authenticated;

-- Solo queste colonne si possono scrivere (niente created_at)
grant insert (id, university_id, amount_eur) on public.donations to anon, authenticated;

drop policy if exists "Atenei leggibili da tutti" on public.universities;
create policy "Atenei leggibili da tutti"
  on public.universities for select
  to anon, authenticated
  using (true);

drop policy if exists "Donazioni leggibili (nessun dato personale)" on public.donations;
create policy "Donazioni leggibili (nessun dato personale)"
  on public.donations for select
  to anon, authenticated
  using (true);

drop policy if exists "Inserimento donazioni da 1 a 10 euro" on public.donations;
create policy "Inserimento donazioni da 1 a 10 euro"
  on public.donations for insert
  to anon, authenticated
  with check (amount_eur between 1 and 10);

-- Nessuna policy di UPDATE o DELETE: con RLS attiva sono vietati a tutti
-- tranne che al proprietario del database (SQL Editor / service role).

-- ---------------------------------------------------------------------
-- 4. REALTIME: i client ricevono ogni INSERT su donations
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'donations'
  ) then
    alter publication supabase_realtime add table public.donations;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 5. DATI INIZIALI ILLUSTRATIVI (stessi valori di src/config.js)
--    goal_eur = studenti × 3 €
-- ---------------------------------------------------------------------

insert into public.universities (slug, name, students, goal_eur, logo_url, seed_donated_eur, sort_order) values
  ('iulm',        'IULM',         6000, 18000,  '/logos/logo-iulm-oro.png',       2473, 1),
  ('bocconi',     'Bocconi',     15000, 45000,  '/logos/logo-bocconi-bianco.png',  6182, 2),
  ('cattolica',   'Cattolica',   30000, 90000,  '/logos/logo-cattolica-bianco.png',9450, 3),
  ('polimi',      'Politecnico', 47000, 141000, '/logos/logo-polimi-bianco.png',  15886, 4),
  ('statale',     'Statale',     60000, 180000, null,                             16740, 5),
  ('bicocca',     'Bicocca',     37000, 111000, null,                             10878, 6),
  ('sanraffaele', 'San Raffaele', 3000, 9000,   null,                              1056, 7)
on conflict (slug) do update set
  name             = excluded.name,
  students         = excluded.students,
  goal_eur         = excluded.goal_eur,
  logo_url         = excluded.logo_url,
  seed_donated_eur = excluded.seed_donated_eur,
  sort_order       = excluded.sort_order;

-- ---------------------------------------------------------------------
-- 6. UTILITÀ PER LA PRESENTAZIONE (eseguire a mano dal SQL Editor)
-- ---------------------------------------------------------------------
-- Azzerare le donazioni della demo (torna ai valori iniziali illustrativi):
--   truncate table public.donations;
--
-- Controllare i totali:
--   select slug, total_eur, pct_goal from public.university_totals order by pct_goal desc;
--   select * from public.milano_totals;
