import { Pool } from "pg";
import {
  BookingPass,
  EventSlot,
  Organizer,
  PortalEvent,
  ScheduleItem,
} from "@/types/portal";
import { createInitialSeedData } from "./seed";

declare global {
  // eslint-disable-next-line no-var
  var __hexoraPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __hexoraPgReadyPromise: Promise<void> | undefined;
}

export function getPostgresConnectionString(): string {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.NETLIFY_DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    ""
  );
}

export function isPostgresConfigured(): boolean {
  return Boolean(getPostgresConnectionString());
}

function shouldUseSsl(connectionString: string): boolean {
  const lower = connectionString.toLowerCase();
  if (lower.includes("sslmode=disable")) return false;
  if (lower.includes("localhost") || lower.includes("127.0.0.1")) return false;
  return true;
}

export function getPgPool(): Pool {
  const connectionString = getPostgresConnectionString();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalThis.__hexoraPgPool) {
    globalThis.__hexoraPgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 10000,
      ssl: shouldUseSsl(connectionString)
        ? { rejectUnauthorized: false }
        : undefined,
    });
  }
  return globalThis.__hexoraPgPool;
}

const BOOTSTRAP_STATEMENTS: string[] = [
  `create table if not exists public.organizers (
    id text primary key,
    name text not null,
    contact text not null unique,
    branch_track text not null default 'personal_celebrations'
      check (branch_track in ('personal_celebrations', 'events_slots')),
    default_payment_details text not null default '',
    telegram_target text not null default '',
    password_hash text not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists idx_organizers_contact on public.organizers (contact)`,
  `create table if not exists public.events (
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
  )`,
  `create index if not exists idx_events_slug on public.events (slug)`,
  `create index if not exists idx_events_public_demo on public.events (is_public, is_demo)`,
  `create index if not exists idx_events_organizer on public.events (organizer_id)`,
  `create index if not exists idx_events_manage_token on public.events (manage_token)`,
  `create table if not exists public.slots (
    id text primary key,
    event_id text not null references public.events(id) on delete cascade,
    slot_label text not null,
    capacity integer not null check (capacity > 0)
  )`,
  `create index if not exists idx_slots_event_id on public.slots (event_id)`,
  `create table if not exists public.bookings_passes (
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
  )`,
  `alter table public.events add column if not exists manage_pin text not null default ''`,
  `alter table public.events add column if not exists event_category text not null default 'wedding'`,
  `alter table public.events add column if not exists dress_code text not null default ''`,
  `alter table public.events add column if not exists age_restriction text not null default ''`,
  `alter table public.events add column if not exists tables_count integer not null default 8`,
  `alter table public.events add column if not exists table_names jsonb not null default '[]'::jsonb`,
  `alter table public.events add column if not exists allow_multi_guest boolean not null default true`,
  `alter table public.events add column if not exists cover_image_url text not null default ''`,
  `alter table public.bookings_passes add column if not exists seat_number text`,
  `create index if not exists idx_bookings_event_id on public.bookings_passes (event_id)`,
  `create index if not exists idx_bookings_slot_id on public.bookings_passes (slot_id)`,
  `create index if not exists idx_bookings_pass_code on public.bookings_passes (pass_code)`,
  `create index if not exists idx_bookings_order_code on public.bookings_passes (order_code)`,
  `create index if not exists idx_bookings_group_code on public.bookings_passes (group_code)`,
  `create index if not exists idx_bookings_payment_lock on public.bookings_passes (payment_status, locked_until)`,
  `create unique index if not exists idx_bookings_unique_table_seat
    on public.bookings_passes (event_id, table_number, seat_number)
    where table_number is not null
      and seat_number is not null
      and rsvp_status = 'attending'
      and payment_status <> 'rejected'`,
  `create table if not exists public.receipt_files (
    filename text primary key,
    content_type text not null default 'image/jpeg',
    data_base64 text not null,
    created_at timestamptz not null default now()
  )`,
];

async function bootstrapPostgres(): Promise<void> {
  const pool = getPgPool();
  for (const stmt of BOOTSTRAP_STATEMENTS) {
    await pool.query(stmt);
  }

  // Եթե բազան դատարկ է, ավտոմատ լցնում ենք մաքուր հայկական ցուցադրական օրինակները
  const countRes = await pool.query<{ cnt: number }>(
    "select count(*)::int as cnt from public.events"
  );
  if ((countRes.rows[0]?.cnt ?? 0) === 0) {
    const seed = createInitialSeedData();

    for (const ev of seed.events) {
      await pool.query(
        `insert into public.events (
          id, owner_id, organizer_id, manage_token, manage_pin, slug, mode,
          event_category, dress_code, age_restriction, theme_preset,
          title, description, event_date, location_name, map_url,
          is_public, is_demo, total_capacity, table_capacity,
          price_amd, service_fee_amd, payment_details, organizer_telegram,
          schedule_items, created_at
        ) values (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25::jsonb,$26
        ) on conflict (id) do nothing`,
        [
          ev.id,
          ev.owner_id,
          ev.organizer_id,
          ev.manage_token,
          ev.manage_pin || "",
          ev.slug,
          ev.mode,
          ev.event_category || (ev.mode === "invitation" ? "wedding" : "private_party"),
          ev.dress_code || "",
          ev.age_restriction || "",
          ev.theme_preset,
          ev.title,
          ev.description,
          ev.event_date,
          ev.location_name,
          ev.map_url,
          ev.is_public,
          ev.is_demo,
          ev.total_capacity,
          ev.table_capacity,
          ev.price_amd,
          ev.service_fee_amd,
          ev.payment_details,
          ev.organizer_telegram,
          JSON.stringify(ev.schedule_items || []),
          ev.created_at,
        ]
      );
    }

    for (const sl of seed.slots) {
      await pool.query(
        `insert into public.slots (id, event_id, slot_label, capacity)
         values ($1, $2, $3, $4) on conflict (id) do nothing`,
        [sl.id, sl.event_id, sl.slot_label, sl.capacity]
      );
    }

    for (const bk of seed.bookings_passes) {
      await pool.query(
        `insert into public.bookings_passes (
          id, event_id, slot_id, group_code, guest_index, group_size,
          order_code, pass_code, guest_name, guest_contact, guests_count,
          rsvp_status, wish_text, table_number, seat_number,
          payment_status, receipt_url, locked_until, pass_status,
          checked_in_at, created_at
        ) values (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
        ) on conflict (id) do nothing`,
        [
          bk.id,
          bk.event_id,
          bk.slot_id,
          bk.group_code,
          bk.guest_index,
          bk.group_size,
          bk.order_code,
          bk.pass_code,
          bk.guest_name,
          bk.guest_contact,
          bk.guests_count,
          bk.rsvp_status,
          bk.wish_text,
          bk.table_number,
          bk.seat_number,
          bk.payment_status,
          bk.receipt_url,
          bk.locked_until,
          bk.pass_status,
          bk.checked_in_at,
          bk.created_at,
        ]
      );
    }
  }
}

export async function ensurePostgresReady(): Promise<Pool> {
  if (!globalThis.__hexoraPgReadyPromise) {
    globalThis.__hexoraPgReadyPromise = bootstrapPostgres().catch((err) => {
      globalThis.__hexoraPgReadyPromise = undefined;
      throw err;
    });
  }
  await globalThis.__hexoraPgReadyPromise;
  return getPgPool();
}

function toIsoStringOrNull(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function toIsoString(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return val ? String(val) : new Date().toISOString();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapPgEvent(row: any): PortalEvent {
  return {
    id: String(row.id),
    owner_id: row.owner_id ?? null,
    organizer_id: row.organizer_id ?? null,
    manage_token: String(row.manage_token),
    manage_pin: String(row.manage_pin || ""),
    slug: String(row.slug),
    mode: row.mode,
    event_category: row.event_category || (row.mode === "invitation" ? "wedding" : "private_party"),
    dress_code: String(row.dress_code || ""),
    age_restriction: String(row.age_restriction || ""),
    theme_preset: row.theme_preset || "classic_aristocratic",
    title: String(row.title),
    description: String(row.description || ""),
    event_date: toIsoString(row.event_date),
    location_name: String(row.location_name),
    map_url: String(row.map_url || ""),
    cover_image_url: String(row.cover_image_url || ""),
    is_public: Boolean(row.is_public),
    is_demo: Boolean(row.is_demo),
    total_capacity: Number(row.total_capacity),
    tables_count:
      row.tables_count !== undefined && row.tables_count !== null
        ? Number(row.tables_count)
        : Math.max(
            1,
            Math.ceil(
              Number(row.total_capacity || 80) / Number(row.table_capacity || 10)
            )
          ),
    table_names: Array.isArray(row.table_names)
      ? (row.table_names as string[])
      : [],
    table_capacity: Number(row.table_capacity || 10),
    allow_multi_guest:
      row.allow_multi_guest === undefined ? true : Boolean(row.allow_multi_guest),
    price_amd: Number(row.price_amd || 0),
    service_fee_amd: Number(row.service_fee_amd || 0),
    payment_details: String(row.payment_details || ""),
    organizer_telegram: String(row.organizer_telegram || ""),
    schedule_items: Array.isArray(row.schedule_items)
      ? (row.schedule_items as ScheduleItem[])
      : [],
    created_at: toIsoString(row.created_at),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapPgSlot(row: any): EventSlot {
  return {
    id: String(row.id),
    event_id: String(row.event_id),
    slot_label: String(row.slot_label),
    capacity: Number(row.capacity),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapPgBooking(row: any): BookingPass {
  return {
    id: String(row.id),
    event_id: String(row.event_id),
    slot_id: row.slot_id ?? null,
    group_code: String(row.group_code || row.order_code),
    guest_index: Number(row.guest_index || 1),
    group_size: Number(row.group_size || 1),
    order_code: String(row.order_code),
    pass_code: String(row.pass_code),
    guest_name: String(row.guest_name),
    guest_contact: String(row.guest_contact || ""),
    guests_count: Number(row.guests_count || 1),
    rsvp_status: row.rsvp_status,
    wish_text: String(row.wish_text || ""),
    table_number: row.table_number ?? null,
    seat_number: row.seat_number ?? null,
    payment_status: row.payment_status,
    receipt_url: row.receipt_url ?? null,
    locked_until: toIsoStringOrNull(row.locked_until),
    pass_status: row.pass_status,
    checked_in_at: toIsoStringOrNull(row.checked_in_at),
    created_at: toIsoString(row.created_at),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapPgOrganizer(row: any): Organizer {
  return {
    id: String(row.id),
    name: String(row.name),
    contact: String(row.contact),
    branch_track: row.branch_track || "personal_celebrations",
    default_payment_details: String(row.default_payment_details || ""),
    telegram_target: String(row.telegram_target || ""),
    password_hash: String(row.password_hash),
    created_at: toIsoString(row.created_at),
  };
}

export async function savePostgresReceiptFile(
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const pool = await ensurePostgresReady();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  await pool.query(
    `insert into public.receipt_files (filename, content_type, data_base64)
     values ($1, $2, $3)
     on conflict (filename) do update set
       content_type = excluded.content_type,
       data_base64 = excluded.data_base64`,
    [safeName, contentType || "image/jpeg", buffer.toString("base64")]
  );
  return `/api/receipts/${encodeURIComponent(safeName)}`;
}

export async function getPostgresReceiptFile(
  filename: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!isPostgresConfigured()) return null;
  const pool = await ensurePostgresReady();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const res = await pool.query<{ content_type: string; data_base64: string }>(
    `select content_type, data_base64 from public.receipt_files where filename = $1`,
    [safeName]
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    buffer: Buffer.from(row.data_base64, "base64"),
    contentType: row.content_type || "application/octet-stream",
  };
}
