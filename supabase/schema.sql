-- HEXORA PORTAL (TS V2.0 + Organizer Workspace) — Supabase / PostgreSQL Schema
-- Ամբողջական սխեմա՝ organizers, events, slots, bookings_passes, RLS քաղաքականություններ և կտրոնների պահոց

create extension if not exists "pgcrypto";

-- 0. organizers աղյուսակ (Կազմակերպիչների անձնական կաբինետներ, ուղղություն և վճարման/Telegram տվյալներ)
create table if not exists public.organizers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null unique,
  branch_track text not null default 'personal_celebrations'
    check (branch_track in ('personal_celebrations', 'events_slots')),
  default_payment_details text not null default '',
  telegram_target text not null default '',
  password_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_organizers_contact on public.organizers (contact);

-- 1. events աղյուսակ
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  organizer_id uuid references public.organizers(id) on delete set null,
  manage_token text not null unique default encode(gen_random_bytes(18), 'hex'),
  manage_pin text not null default '',
  slug text not null unique,
  mode text not null check (mode in ('invitation', 'ticket_slot')),
  event_category text not null default 'wedding',
  dress_code text not null default '',
  age_restriction text not null default '',
  theme_preset text not null default 'classic_aristocratic'
    check (theme_preset in ('classic_aristocratic', 'warm_family', 'evening_night')),
  title text not null,
  description text not null default '',
  event_date timestamptz not null,
  location_name text not null,
  map_url text not null default '',
  is_public boolean not null default false,
  is_demo boolean not null default false,
  total_capacity integer not null default 100 check (total_capacity > 0),
  tables_count integer not null default 8 check (tables_count >= 0),
  table_names jsonb not null default '[]'::jsonb,
  table_capacity integer not null default 10 check (table_capacity > 0),
  allow_multi_guest boolean not null default true,
  price_amd integer not null default 0 check (price_amd >= 0),
  service_fee_amd integer not null default 0 check (service_fee_amd >= 0),
  payment_details text not null default '',
  organizer_telegram text not null default '',
  schedule_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_events_slug on public.events (slug);
create index if not exists idx_events_public_demo on public.events (is_public, is_demo);
create index if not exists idx_events_owner on public.events (owner_id);
create index if not exists idx_events_organizer on public.events (organizer_id);
create index if not exists idx_events_manage_token on public.events (manage_token);

-- 2. slots աղյուսակ (ժամային սլոթերի համար)
create table if not exists public.slots (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  slot_label text not null,
  capacity integer not null check (capacity > 0)
);

create index if not exists idx_slots_event_id on public.slots (event_id);

-- 3. bookings_passes աղյուսակ (1 հյուր = 1 անհատական QR անցագիր)
create table if not exists public.bookings_passes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  slot_id uuid references public.slots(id) on delete set null,
  group_code text not null default '',
  guest_index integer not null default 1 check (guest_index >= 1),
  group_size integer not null default 1 check (group_size >= 1),
  order_code text not null,
  pass_code text not null unique,
  guest_name text not null,
  guest_contact text not null default '',
  guests_count integer not null default 1 check (guests_count >= 1),
  rsvp_status text not null default 'attending' check (rsvp_status in ('attending', 'declined')),
  wish_text text not null default '',
  table_number text,
  seat_number text,
  payment_status text not null default 'free' check (payment_status in ('free', 'pending', 'paid', 'rejected')),
  receipt_url text,
  locked_until timestamptz,
  pass_status text not null default 'pending' check (pass_status in ('pending', 'active', 'used')),
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_bookings_event_id on public.bookings_passes (event_id);
create index if not exists idx_bookings_slot_id on public.bookings_passes (slot_id);
create index if not exists idx_bookings_pass_code on public.bookings_passes (pass_code);
create index if not exists idx_bookings_order_code on public.bookings_passes (order_code);
create index if not exists idx_bookings_group_code on public.bookings_passes (group_code);
create index if not exists idx_bookings_payment_lock on public.bookings_passes (payment_status, locked_until);
create unique index if not exists idx_bookings_unique_table_seat
  on public.bookings_passes (event_id, table_number, seat_number)
  where table_number is not null
    and seat_number is not null
    and rsvp_status = 'attending'
    and payment_status <> 'rejected';

-- 4. Ազատ տեղերի հաշվարկ (հանում է բոլոր paid/free և չժամկետանց pending ամրագրումները)
create or replace function public.get_event_reserved_count(p_event_id uuid, p_slot_id uuid default null)
returns integer
language sql
stable
as $$
  select coalesce(sum(guests_count), 0)::integer
  from public.bookings_passes
  where event_id = p_event_id
    and rsvp_status = 'attending'
    and (p_slot_id is null or slot_id = p_slot_id)
    and (
      payment_status in ('paid', 'free')
      or (payment_status = 'pending' and locked_until is not null and locked_until > now())
    );
$$;

-- 5. Row Level Security (RLS)
alter table public.organizers enable row level security;
alter table public.events enable row level security;
alter table public.slots enable row level security;
alter table public.bookings_passes enable row level security;

drop policy if exists "Public can view public or demo events" on public.events;
create policy "Public can view demo showcase events only"
  on public.events for select
  using (is_demo = true or auth.uid() = owner_id);

drop policy if exists "Owners can manage own events" on public.events;
create policy "Owners can manage own events"
  on public.events for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Slots readable for visible events" on public.slots;
create policy "Slots readable for visible events"
  on public.slots for select
  using (
    exists (
      select 1 from public.events e
      where e.id = slots.event_id
        and (e.is_public = true or e.is_demo = true or e.owner_id = auth.uid())
    )
  );

drop policy if exists "Owners can manage slots" on public.slots;
create policy "Owners can manage slots"
  on public.slots for all
  using (
    exists (
      select 1 from public.events e
      where e.id = slots.event_id and e.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners can view and update event bookings" on public.bookings_passes;
create policy "Owners can view and update event bookings"
  on public.bookings_passes for all
  using (
    exists (
      select 1 from public.events e
      where e.id = bookings_passes.event_id and e.owner_id = auth.uid()
    )
  );

-- 6. Storage bucket վճարման կտրոնների համար
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

drop policy if exists "Receipts public read" on storage.objects;
create policy "Receipts public read"
  on storage.objects for select
  using (bucket_id = 'receipts');

drop policy if exists "Receipts public upload" on storage.objects;
create policy "Receipts public upload"
  on storage.objects for insert
  with check (bucket_id = 'receipts');
