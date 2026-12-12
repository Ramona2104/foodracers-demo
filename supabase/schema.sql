-- =====================================================================
-- UNA VINTA – CHIUDIAMO LA PARTITA · schema Supabase (v2)
--
-- Come si usa: Supabase → SQL Editor → New query → incolla tutto → Run.
-- Si può rieseguire: aggiorna tabelle, view, funzioni e policy senza
-- cancellare i dati già raccolti.
--
-- Flusso:
--   1. la landing salva un INTENTO di donazione (donation_intents) e
--      apre la pagina donazioni ufficiale Rotary con ?ref=<id intento>;
--   2. la donazione vera la conferma il Distretto (webhook o import CSV)
--      chiamando confirm_donation(ref, importo) con la chiave service_role;
--   3. chi non dona può entrare come «tifoso» (supporters);
--   4. le serate Una Vinta Lab raccolgono iscrizioni (lab_signups).
--
-- Privacy: dal client si può SOLO inserire. Email e nomi non sono mai
-- leggibili con la chiave pubblica. La classifica legge solo
-- derby_events (nessun dato personale) e le view aggregate.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ATENEI
-- ---------------------------------------------------------------------

create table if not exists public.universities (
  id               smallint generated always as identity primary key,
  slug             text    not null unique check (slug ~ '^[a-z0-9-]+$'),
  name             text    not null,
  students         integer not null check (students > 0),
  goal_eur         integer not null check (goal_eur > 0),   -- obiettivo in euro GIÀ moltiplicati ×3
  logo_url         text,
  seed_donated_eur integer not null default 0 check (seed_donated_eur >= 0), -- raccolta iniziale ILLUSTRATIVA (prima del ×3)
  sort_order       smallint not null default 0
);
alter table public.universities add column if not exists seed_supporters integer not null default 0;

comment on table public.universities is 'Atenei del derby. goal_eur = studenti × 3 € (1 € a studente, triplicato dalla Gates Foundation).';

-- ---------------------------------------------------------------------
-- 2. INTENTI DI DONAZIONE (raccolti PRIMA del redirect alla pagina Rotary)
-- ---------------------------------------------------------------------

create table if not exists public.donation_intents (
  id                   uuid        primary key default gen_random_uuid(),  -- = ref passato alla pagina Rotary
  university_id        smallint    not null references public.universities(id),
  amount_eur           integer     not null check (amount_eur between 1 and 1000),
  email                text        check (email is null or (length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  optin                boolean     not null default false,
  utm_source           text        check (length(utm_source) <= 100),
  utm_campaign         text        check (length(utm_campaign) <= 100),
  created_at           timestamptz not null default now(),
  confirmed            boolean     not null default false,  -- true quando il Distretto conferma la donazione
  confirmed_amount_eur numeric(10, 2),
  confirmed_at         timestamptz,
  constraint email_solo_con_optin check (email is null or optin)  -- GDPR: nessuna email senza consenso
);
create index if not exists donation_intents_university_idx on public.donation_intents (university_id);

comment on table public.donation_intents is 'Intenti di donazione. Il derby li conta come STIMA finché il Distretto non li conferma (confirmed).';

-- ---------------------------------------------------------------------
-- 3. TIFOSI («Non ora? Gioca lo stesso»)
-- ---------------------------------------------------------------------

create table if not exists public.supporters (
  id            uuid        primary key default gen_random_uuid(),
  university_id smallint    not null references public.universities(id),
  email         text        not null check (length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  consent       boolean     not null check (consent),  -- consenso esplicito obbligatorio
  created_at    timestamptz not null default now()
);
create unique index if not exists supporters_email_unique on public.supporters (lower(email));

-- ---------------------------------------------------------------------
-- 4. ISCRIZIONI ALLE SERATE UNA VINTA LAB
-- ---------------------------------------------------------------------

create table if not exists public.lab_signups (
  id              uuid        primary key default gen_random_uuid(),
  name            text        not null check (length(trim(name)) between 1 and 80),
  email           text        not null check (length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  university_id   smallint    not null references public.universities(id),
  battle          text        check (length(battle) <= 300),  -- «Che battaglia vorresti chiudere?» (facoltativo)
  privacy_consent boolean     not null check (privacy_consent),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. EVENTI DEL DERBY (pubblici, senza dati personali)
--    Li scrivono solo i trigger qui sotto. Il client li legge e li
--    riceve in tempo reale (Supabase Realtime).
-- ---------------------------------------------------------------------

create table if not exists public.derby_events (
  id            uuid          primary key default gen_random_uuid(),
  university_id smallint      not null references public.universities(id),
  kind          text          not null check (kind in ('intent', 'supporter', 'confirmed')),
  amount_eur    numeric(10, 2),
  created_at    timestamptz   not null default now()
);
create index if not exists derby_events_created_at_idx on public.derby_events (created_at desc);
create index if not exists derby_events_university_idx on public.derby_events (university_id, kind);

create or replace function public.tg_intent_to_derby() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- stesso id dell'intento: il client che dona riconosce il proprio evento
  insert into public.derby_events (id, university_id, kind, amount_eur, created_at)
  values (new.id, new.university_id, 'intent', new.amount_eur, new.created_at);
  return new;
end $$;

create or replace function public.tg_supporter_to_derby() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.derby_events (id, university_id, kind, amount_eur, created_at)
  values (new.id, new.university_id, 'supporter', null, new.created_at);
  return new;
end $$;

drop trigger if exists donation_intents_to_derby on public.donation_intents;
create trigger donation_intents_to_derby after insert on public.donation_intents
  for each row execute function public.tg_intent_to_derby();

drop trigger if exists supporters_to_derby on public.supporters;
create trigger supporters_to_derby after insert on public.supporters
  for each row execute function public.tg_supporter_to_derby();

-- ---------------------------------------------------------------------
-- 6. CONFERMA DELLE DONAZIONI (solo server: webhook / import CSV del Distretto)
--    select public.confirm_donation('<ref>', 10.00);
-- ---------------------------------------------------------------------

create or replace function public.confirm_donation(p_ref uuid, p_amount_eur numeric)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_university smallint;
begin
  if p_amount_eur is null or p_amount_eur <= 0 then
    raise exception 'Importo non valido';
  end if;
  update public.donation_intents
     set confirmed = true, confirmed_amount_eur = p_amount_eur, confirmed_at = now()
   where id = p_ref and not confirmed
  returning university_id into v_university;
  if not found then
    return false;  -- ref inesistente o già confermato
  end if;
  insert into public.derby_events (university_id, kind, amount_eur)
  values (v_university, 'confirmed', p_amount_eur);
  return true;
end $$;

revoke all on function public.confirm_donation(uuid, numeric) from public, anon, authenticated;
revoke all on function public.tg_intent_to_derby() from public, anon, authenticated;
revoke all on function public.tg_supporter_to_derby() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.confirm_donation(uuid, numeric) to service_role;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 7. VIEW AGGREGATE PER IL DERBY
--    estimated_* = stima dagli intenti (prototipo)
--    confirmed_* = solo donazioni confermate dal Distretto (produzione)
--    Moltiplicatore Gates Foundation ×3; costo indicativo di una dose 0,60 €.
--    Se cambi questi valori, cambiali anche in src/config.js.
-- ---------------------------------------------------------------------

drop view if exists public.milano_totals;
drop view if exists public.university_totals;

create view public.university_totals
with (security_invoker = true) as
select
  u.id,
  u.slug,
  u.name,
  u.students,
  u.goal_eur,
  u.logo_url,
  u.sort_order,
  (u.seed_donated_eur + coalesce(sum(e.amount_eur) filter (where e.kind = 'intent'), 0))::numeric(12, 2)    as estimated_donated_eur,
  (u.seed_donated_eur + coalesce(sum(e.amount_eur) filter (where e.kind = 'confirmed'), 0))::numeric(12, 2) as confirmed_donated_eur,
  round(100.0 * (u.seed_donated_eur + coalesce(sum(e.amount_eur) filter (where e.kind = 'intent'), 0)) * 3 / u.goal_eur, 2) as estimated_pct_goal,
  (u.seed_supporters + count(e.id) filter (where e.kind = 'supporter'))::integer                             as supporters
from public.universities u
left join public.derby_events e on e.university_id = u.id
group by u.id;

create view public.milano_totals
with (security_invoker = true) as
select
  sum(estimated_donated_eur) * 3                               as estimated_total_eur,
  sum(confirmed_donated_eur) * 3                               as confirmed_total_eur,
  sum(goal_eur)::integer                                       as goal_eur,
  round(100.0 * sum(estimated_donated_eur) * 3 / sum(goal_eur), 2) as estimated_pct_goal,
  floor(sum(estimated_donated_eur) * 3 / 0.60)::integer        as estimated_doses,
  floor(sum(goal_eur) / 0.60)::integer                         as doses_goal,
  sum(supporters)::integer                                     as supporters
from public.university_totals;

-- ---------------------------------------------------------------------
-- 8. SICUREZZA: Row Level Security + permessi minimi
--    Chiave pubblica (anon / publishable):
--      ✔ legge atenei, derby_events e le view aggregate
--      ✔ inserisce intenti (1–1000 €), tifosi, iscrizioni al Lab
--      ✘ non legge MAI email, nomi o intenti
--      ✘ non modifica e non cancella nulla
--      ✘ non può confermare donazioni né scegliere date e stato
-- ---------------------------------------------------------------------

alter table public.universities     enable row level security;
alter table public.donation_intents enable row level security;
alter table public.supporters       enable row level security;
alter table public.lab_signups      enable row level security;
alter table public.derby_events     enable row level security;

revoke all on public.universities, public.donation_intents, public.supporters, public.lab_signups, public.derby_events,
              public.university_totals, public.milano_totals
  from anon, authenticated;

grant select on public.universities, public.derby_events, public.university_totals, public.milano_totals
  to anon, authenticated;

grant insert (id, university_id, amount_eur, email, optin, utm_source, utm_campaign) on public.donation_intents to anon, authenticated;
grant insert (id, university_id, email, consent)                                     on public.supporters       to anon, authenticated;
grant insert (id, name, email, university_id, battle, privacy_consent)              on public.lab_signups      to anon, authenticated;

drop policy if exists "Atenei leggibili da tutti" on public.universities;
create policy "Atenei leggibili da tutti" on public.universities
  for select to anon, authenticated using (true);

drop policy if exists "Eventi del derby leggibili (nessun dato personale)" on public.derby_events;
create policy "Eventi del derby leggibili (nessun dato personale)" on public.derby_events
  for select to anon, authenticated using (true);

drop policy if exists "Inserimento intenti di donazione" on public.donation_intents;
create policy "Inserimento intenti di donazione" on public.donation_intents
  for insert to anon, authenticated
  with check (amount_eur between 1 and 1000 and (email is null or optin) and not confirmed);

drop policy if exists "Inserimento tifosi con consenso" on public.supporters;
create policy "Inserimento tifosi con consenso" on public.supporters
  for insert to anon, authenticated with check (consent);

drop policy if exists "Iscrizione al Lab con consenso privacy" on public.lab_signups;
create policy "Iscrizione al Lab con consenso privacy" on public.lab_signups
  for insert to anon, authenticated with check (privacy_consent);

-- Nessuna policy di SELECT su donation_intents, supporters, lab_signups:
-- i dati personali si leggono solo dalla dashboard Supabase o con la service_role.

-- ---------------------------------------------------------------------
-- 9. REALTIME: i client ricevono ogni nuovo evento del derby
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'derby_events'
  ) then
    alter publication supabase_realtime add table public.derby_events;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 10. DATI INIZIALI ILLUSTRATIVI (stessi valori di src/config.js)
-- ---------------------------------------------------------------------

insert into public.universities (slug, name, students, goal_eur, logo_url, seed_donated_eur, seed_supporters, sort_order) values
  ('iulm',        'IULM',         6000, 18000,  '/logos/logo-iulm-bianco.png',     2473, 214, 1),
  ('bocconi',     'Bocconi',     15000, 45000,  '/logos/logo-bocconi-bianco.png',  6182, 388, 2),
  ('cattolica',   'Cattolica',   30000, 90000,  '/logos/logo-cattolica-bianco.png',9450, 301, 3),
  ('polimi',      'Politecnico', 47000, 141000, '/logos/logo-polimi-bianco.png',  15886, 452, 4),
  ('statale',     'Statale',     60000, 180000, null,                             16740, 517, 5),
  ('bicocca',     'Bicocca',     37000, 111000, null,                             10878, 296, 6),
  ('sanraffaele', 'San Raffaele', 3000, 9000,   null,                              1056,  97, 7)
on conflict (slug) do update set
  name             = excluded.name,
  students         = excluded.students,
  goal_eur         = excluded.goal_eur,
  logo_url         = excluded.logo_url,
  seed_donated_eur = excluded.seed_donated_eur,
  seed_supporters  = excluded.seed_supporters,
  sort_order       = excluded.sort_order;

-- ---------------------------------------------------------------------
-- 11. UTILITÀ (da eseguire a mano nel SQL Editor)
-- ---------------------------------------------------------------------
-- Azzerare i dati della demo (le iscrizioni al Lab restano):
--   truncate table public.derby_events, public.donation_intents, public.supporters;
--
-- Confermare una donazione arrivata sulla pagina Rotary:
--   select public.confirm_donation('<ref>', 10);
--
-- Se avevi eseguito la versione 1 dello script, la vecchia tabella non serve più:
--   drop table if exists public.donations;
