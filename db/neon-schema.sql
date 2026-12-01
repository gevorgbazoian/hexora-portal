-- HEXORA PORTAL — Cloud PostgreSQL Schema (Neon Postgres / Netlify DB / Railway / Render)
-- ԿԱՐԵՎՈՐ․ Այս սխեման ավտոմատ ստեղծվում է նաև առաջին հարցման պահին, երբ DATABASE_URL-ը լրացված է։

-- 1. Կազմակերպիչներ
create table if not exists public.organizers (
  id text primary key,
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

-- 2. Միջոցառումներ և հրավիրատոմսեր
create table if not exists public.events (
  id text primary key,
  owner_id text,
  organizer_id text references public.organizers(id) on delete set null,
  manage_token text not null unique,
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
create index if not exists idx_events_organizer on public.events (organizer_id);
create index if not exists idx_events_manage_token on public.events (manage_token);

-- 3. Ժամային ընտրություններ (slots)
create table if not exists public.slots (
  id text primary key,
  event_id text not null references public.events(id) on delete cascade,
  slot_label text not null,
  capacity integer not null check (capacity > 0)
);

create index if not exists idx_slots_event_id on public.slots (event_id);

-- 4. Հյուրերի ամրագրումներ և անհատական QR անցագրեր (1 հյուր = 1 QR = 1 տեղ)
create table if not exists public.bookings_passes (
  id text primary key,
  event_id text not null references public.events(id) on delete cascade,
  slot_id text references public.slots(id) on delete set null,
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

-- 5. Վճարման կտրոնների պահոց (աշխատում է անսխալ նաև serverless միջավայրում)
create table if not exists public.receipt_files (
  filename text primary key,
  content_type text not null default 'image/jpeg',
  data_base64 text not null,
  created_at timestamptz not null default now()
);
