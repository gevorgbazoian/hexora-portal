import crypto from "crypto";
import {
  AdminBookingView,
  AdminUserRecord,
  BookingPass,
  EventCategory,
  EventMode,
  EventSlot,
  EventThemePreset,
  EventWithAvailability,
  Organizer,
  OrganizerTrack,
  PassStatus,
  PaymentStatus,
  PortalEvent,
  PublicOrganizer,
  PublicPassItem,
  PublicPassView,
  RsvpStatus,
  ScheduleItem,
  SlotWithAvailability,
  UserProfileParticipation,
  UserProfileSnapshot,
} from "@/types/portal";
import {
  validateGuestContact,
  validateOrganizerContactInput,
} from "@/lib/contact-validation";
import {
  generateManageToken,
  hashOrganizerPassword,
  normalizeOrganizerContact,
  verifyOrganizerPassword,
} from "@/lib/organizer-auth";
import {
  createCleanSlug,
  generateOrderCode,
  generatePassCode,
  isBookingHoldingSeat,
} from "@/lib/format";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import { uploadReceiptToCloudinary } from "@/lib/cloud-storage";
import { sanitizeEventCategory } from "@/lib/event-categories";
import {
  ensurePostgresReady,
  isPostgresConfigured,
  mapPgBooking,
  mapPgEvent,
  mapPgOrganizer,
  mapPgSlot,
  savePostgresReceiptFile,
} from "./postgres";
import {
  readLocalStore,
  saveLocalReceiptFile,
  writeLocalStore,
} from "./local-store";

function computeEventAvailability(
  event: PortalEvent,
  eventSlots: EventSlot[],
  eventBookings: BookingPass[]
): EventWithAvailability {
  const activeBookings = eventBookings.filter(isBookingHoldingSeat);

  const slots: SlotWithAvailability[] = eventSlots.map((slot) => {
    const reserved = activeBookings
      .filter((b) => b.slot_id === slot.id)
      .reduce((sum, b) => sum + b.guests_count, 0);
    return {
      ...slot,
      reserved_count: reserved,
      remaining_count: Math.max(0, slot.capacity - reserved),
    };
  });

  const reservedTotal = activeBookings.reduce(
    (sum, b) => sum + b.guests_count,
    0
  );
  const effectiveCapacity =
    slots.length > 0
      ? slots.reduce((sum, s) => sum + s.capacity, 0)
      : event.total_capacity;

  return {
    ...event,
    slots,
    reserved_count: reservedTotal,
    remaining_count: Math.max(0, effectiveCapacity - reservedTotal),
  };
}

export async function listHomepageEvents(): Promise<EventWithAvailability[]> {
  // Գլխավոր էջում ցուցադրվում են ՄԻԱՅՆ հատուկ պատրաստված ցուցադրական օրինակները (is_demo = true):
  // Իրական անձնական տոները և իրական կազմակերպիչների միջոցառումները երբեք չեն երևում գլխավոր էջում։
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const eventsRes = await pool.query(
      "select * from public.events where is_demo = true order by created_at desc"
    );
    const events = eventsRes.rows.map(mapPgEvent);
    if (events.length === 0) return [];

    const eventIds = events.map((e) => e.id);
    const [slotsRes, bookingsRes] = await Promise.all([
      pool.query("select * from public.slots where event_id = any($1::text[])", [
        eventIds,
      ]),
      pool.query(
        "select * from public.bookings_passes where event_id = any($1::text[])",
        [eventIds]
      ),
    ]);

    const slots = slotsRes.rows.map(mapPgSlot);
    const bookings = bookingsRes.rows.map(mapPgBooking);

    return events.map((event) =>
      computeEventAvailability(
        event,
        slots.filter((s) => s.event_id === event.id),
        bookings.filter((b) => b.event_id === event.id)
      )
    );
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: events, error } = await sb
      .from("events")
      .select("*")
      .eq("is_demo", true)
      .order("created_at", { ascending: false });

    if (error || !events) {
      console.error("Supabase listHomepageEvents error:", error);
      return [];
    }

    const eventIds = events.map((e) => e.id);
    if (eventIds.length === 0) return [];

    const [{ data: slots }, { data: bookings }] = await Promise.all([
      sb.from("slots").select("*").in("event_id", eventIds),
      sb.from("bookings_passes").select("*").in("event_id", eventIds),
    ]);

    return (events as PortalEvent[])
      .filter((e) => e.is_demo)
      .map((event) =>
        computeEventAvailability(
          event,
          ((slots || []) as EventSlot[]).filter((s) => s.event_id === event.id),
          ((bookings || []) as BookingPass[]).filter(
            (b) => b.event_id === event.id
          )
        )
      );
  }

  const store = readLocalStore();
  const visibleEvents = store.events.filter((e) => e.is_demo);
  return visibleEvents.map((event) =>
    computeEventAvailability(
      event,
      store.slots.filter((s) => s.event_id === event.id),
      store.bookings_passes.filter((b) => b.event_id === event.id)
    )
  );
}

/**
 * Գլխավոր էջի «Բոլոր միջոցառումները» ցուցափեղկ — վերադարձնում է ՄԻԱՅՆ Public (is_public = true)
 * և Միջոցառումների (mode = 'ticket_slot') իրադարձությունները։
 * Անձնական տոները (mode = 'invitation') և փակ (Private) միջոցառումները ԵՐԲԵՔ չեն ցուցադրվում։
 */
export async function listPublicEvents(): Promise<EventWithAvailability[]> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const eventsRes = await pool.query(
      "select * from public.events where is_public = true and mode = 'ticket_slot' order by is_demo asc, event_date asc, created_at desc"
    );
    const events = eventsRes.rows.map(mapPgEvent);
    if (events.length === 0) return [];

    const eventIds = events.map((e) => e.id);
    const [slotsRes, bookingsRes] = await Promise.all([
      pool.query("select * from public.slots where event_id = any($1::text[])", [
        eventIds,
      ]),
      pool.query(
        "select * from public.bookings_passes where event_id = any($1::text[])",
        [eventIds]
      ),
    ]);

    const slots = slotsRes.rows.map(mapPgSlot);
    const bookings = bookingsRes.rows.map(mapPgBooking);

    return events.map((event) =>
      computeEventAvailability(
        event,
        slots.filter((s) => s.event_id === event.id),
        bookings.filter((b) => b.event_id === event.id)
      )
    );
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: events, error } = await sb
      .from("events")
      .select("*")
      .eq("is_public", true)
      .eq("mode", "ticket_slot")
      .order("event_date", { ascending: true });

    if (error || !events || events.length === 0) return [];

    const eventIds = events.map((e) => e.id);
    const [{ data: slots }, { data: bookings }] = await Promise.all([
      sb.from("slots").select("*").in("event_id", eventIds),
      sb.from("bookings_passes").select("*").in("event_id", eventIds),
    ]);

    return (events as PortalEvent[])
      .filter((e) => e.is_public && e.mode === "ticket_slot")
      .sort((a, b) => Number(a.is_demo) - Number(b.is_demo))
      .map((event) =>
        computeEventAvailability(
          event,
          ((slots || []) as EventSlot[]).filter((s) => s.event_id === event.id),
          ((bookings || []) as BookingPass[]).filter(
            (b) => b.event_id === event.id
          )
        )
      );
  }

  const store = readLocalStore();
  return store.events
    .filter((e) => e.is_public && e.mode === "ticket_slot")
    .sort((a, b) => {
      if (a.is_demo !== b.is_demo) return Number(a.is_demo) - Number(b.is_demo);
      return new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
    })
    .map((event) =>
      computeEventAvailability(
        event,
        store.slots.filter((s) => s.event_id === event.id),
        store.bookings_passes.filter((b) => b.event_id === event.id)
      )
    );
}

export async function getEventBySlug(
  slug: string
): Promise<EventWithAvailability | null> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const evRes = await pool.query(
      "select * from public.events where slug = $1 limit 1",
      [slug]
    );
    if (evRes.rows.length === 0) return null;
    const event = mapPgEvent(evRes.rows[0]);

    const [slotsRes, bookingsRes] = await Promise.all([
      pool.query("select * from public.slots where event_id = $1", [event.id]),
      pool.query("select * from public.bookings_passes where event_id = $1", [
        event.id,
      ]),
    ]);

    return computeEventAvailability(
      event,
      slotsRes.rows.map(mapPgSlot),
      bookingsRes.rows.map(mapPgBooking)
    );
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: event, error } = await sb
      .from("events")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !event) return null;

    const [{ data: slots }, { data: bookings }] = await Promise.all([
      sb.from("slots").select("*").eq("event_id", event.id),
      sb.from("bookings_passes").select("*").eq("event_id", event.id),
    ]);

    return computeEventAvailability(
      event as PortalEvent,
      (slots || []) as EventSlot[],
      (bookings || []) as BookingPass[]
    );
  }

  const store = readLocalStore();
  const event = store.events.find((e) => e.slug === slug);
  if (!event) return null;

  return computeEventAvailability(
    event,
    store.slots.filter((s) => s.event_id === event.id),
    store.bookings_passes.filter((b) => b.event_id === event.id)
  );
}

export async function listAdminEvents(
  ownerId?: string | null
): Promise<EventWithAvailability[]> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const evRes = ownerId
      ? await pool.query(
          "select * from public.events where owner_id = $1 or is_demo = true order by created_at desc",
          [ownerId]
        )
      : await pool.query("select * from public.events order by created_at desc");

    const events = evRes.rows.map(mapPgEvent);
    if (events.length === 0) return [];
    const eventIds = events.map((e) => e.id);

    const [slotsRes, bookingsRes] = await Promise.all([
      pool.query("select * from public.slots where event_id = any($1::text[])", [
        eventIds,
      ]),
      pool.query(
        "select * from public.bookings_passes where event_id = any($1::text[])",
        [eventIds]
      ),
    ]);

    const slots = slotsRes.rows.map(mapPgSlot);
    const bookings = bookingsRes.rows.map(mapPgBooking);

    return events.map((event) =>
      computeEventAvailability(
        event,
        slots.filter((s) => s.event_id === event.id),
        bookings.filter((b) => b.event_id === event.id)
      )
    );
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    let query = sb
      .from("events")
      .select("*")
      .order("created_at", { ascending: false });

    if (ownerId) {
      query = query.or(`owner_id.eq.${ownerId},is_demo.eq.true`);
    }

    const { data: events, error } = await query;
    if (error || !events) return [];

    const eventIds = events.map((e) => e.id);
    if (eventIds.length === 0) return [];

    const [{ data: slots }, { data: bookings }] = await Promise.all([
      sb.from("slots").select("*").in("event_id", eventIds),
      sb.from("bookings_passes").select("*").in("event_id", eventIds),
    ]);

    return (events as PortalEvent[]).map((event) =>
      computeEventAvailability(
        event,
        ((slots || []) as EventSlot[]).filter((s) => s.event_id === event.id),
        ((bookings || []) as BookingPass[]).filter(
          (b) => b.event_id === event.id
        )
      )
    );
  }

  const store = readLocalStore();
  return [...store.events]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .map((event) =>
      computeEventAvailability(
        event,
        store.slots.filter((s) => s.event_id === event.id),
        store.bookings_passes.filter((b) => b.event_id === event.id)
      )
    );
}

export interface CreateEventInput {
  owner_id?: string | null;
  organizer_id?: string | null;
  mode: EventMode;
  event_category?: EventCategory;
  dress_code?: string;
  age_restriction?: string;
  theme_preset?: EventThemePreset;
  title: string;
  description: string;
  event_date: string;
  location_name: string;
  map_url?: string;
  cover_image_url?: string;
  is_public?: boolean;
  total_capacity: number;
  tables_count?: number;
  table_names?: string[];
  table_capacity?: number;
  allow_multi_guest?: boolean;
  price_amd?: number;
  service_fee_amd?: number;
  payment_details?: string;
  organizer_telegram?: string;
  schedule_items?: ScheduleItem[];
  slots?: Array<{ slot_label: string; capacity: number }>;
}

const VALID_THEMES: EventThemePreset[] = [
  "classic_aristocratic",
  "warm_family",
  "evening_night",
];

function sanitizeThemePreset(raw?: string): EventThemePreset {
  if (raw && VALID_THEMES.includes(raw as EventThemePreset)) {
    return raw as EventThemePreset;
  }
  return "classic_aristocratic";
}

export async function createEvent(
  input: CreateEventInput
): Promise<EventWithAvailability> {
  // Անձնական տոները (invitation) միշտ փակ են (Private), իսկ միջոցառումները (ticket_slot) կարող են լինել Public կամ Private
  const isPublic = input.mode === "invitation" ? false : Boolean(input.is_public);
  const coverImageUrl = (input.cover_image_url || "").trim().slice(0, 600);
  const themePreset = sanitizeThemePreset(input.theme_preset);
  const eventCategory = sanitizeEventCategory(input.event_category, input.mode);
  const dressCode = (input.dress_code || "").trim().slice(0, 140);
  const ageRestriction = (input.age_restriction || "").trim().slice(0, 24);
  const priceAmd = input.mode === "invitation" ? 0 : Math.max(0, Number(input.price_amd) || 0);
  const serviceFeeAmd =
    input.mode === "invitation" ? 0 : Math.max(0, Number(input.service_fee_amd) || 0);
  const cleanSlots = (input.slots || [])
    .filter((s) => s.slot_label.trim() && Number(s.capacity) > 0)
    .map((s) => ({
      slot_label: s.slot_label.trim(),
      capacity: Math.max(1, Math.floor(Number(s.capacity))),
    }));

  const effectiveCapacity =
    cleanSlots.length > 0
      ? cleanSlots.reduce((sum, s) => sum + s.capacity, 0)
      : Math.max(1, Math.floor(Number(input.total_capacity) || 50));

  const tableCapacity = Math.max(
    1,
    Math.min(50, Math.floor(Number(input.table_capacity) || 10))
  );
  const tablesCount =
    input.tables_count !== undefined
      ? Math.max(0, Math.min(200, Math.floor(Number(input.tables_count))))
      : Math.max(1, Math.min(200, Math.ceil(effectiveCapacity / tableCapacity)));
  const tableNames =
    Array.isArray(input.table_names) && input.table_names.length > 0
      ? input.table_names.map((n) => String(n).trim()).filter(Boolean)
      : Array.from({ length: tablesCount }, (_, i) => `Սեղան № ${i + 1}`);
  const allowMultiGuest =
    input.allow_multi_guest === undefined ? true : Boolean(input.allow_multi_guest);
  const slug = createCleanSlug(input.title);
  const manageToken = generateManageToken();
  const managePin = String(crypto.randomInt(1000, 10000));

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const evRes = await pool.query(
      `insert into public.events (
        id, owner_id, organizer_id, manage_token, manage_pin, slug, mode,
        event_category, dress_code, age_restriction, theme_preset,
        title, description, event_date, location_name, map_url, cover_image_url,
        is_public, is_demo, total_capacity, tables_count, table_names,
        table_capacity, allow_multi_guest,
        price_amd, service_fee_amd, payment_details, organizer_telegram,
        schedule_items, created_at
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22::jsonb,$23,$24,$25,$26,$27,$28,$29::jsonb,$30
      ) returning *`,
      [
        id,
        input.owner_id || null,
        input.organizer_id || null,
        manageToken,
        managePin,
        slug,
        input.mode,
        eventCategory,
        dressCode,
        ageRestriction,
        themePreset,
        input.title.trim(),
        (input.description || "").trim(),
        new Date(input.event_date).toISOString(),
        input.location_name.trim(),
        (input.map_url || "").trim(),
        coverImageUrl,
        isPublic,
        false,
        effectiveCapacity,
        tablesCount,
        JSON.stringify(tableNames),
        tableCapacity,
        allowMultiGuest,
        priceAmd,
        serviceFeeAmd,
        (input.payment_details || "").trim(),
        (input.organizer_telegram || "").trim(),
        JSON.stringify(input.schedule_items || []),
        createdAt,
      ]
    );
    const createdEvent = mapPgEvent(evRes.rows[0]);

    const createdSlots: EventSlot[] = [];
    for (const s of cleanSlots) {
      const slotId = crypto.randomUUID();
      const sRes = await pool.query(
        `insert into public.slots (id, event_id, slot_label, capacity)
         values ($1, $2, $3, $4) returning *`,
        [slotId, createdEvent.id, s.slot_label, s.capacity]
      );
      createdSlots.push(mapPgSlot(sRes.rows[0]));
    }

    return computeEventAvailability(createdEvent, createdSlots, []);
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: created, error } = await sb
      .from("events")
      .insert({
        owner_id: input.owner_id || null,
        organizer_id: input.organizer_id || null,
        manage_token: manageToken,
        manage_pin: managePin,
        slug,
        mode: input.mode,
        event_category: eventCategory,
        dress_code: dressCode,
        age_restriction: ageRestriction,
        theme_preset: themePreset,
        title: input.title.trim(),
        description: (input.description || "").trim(),
        event_date: new Date(input.event_date).toISOString(),
        location_name: input.location_name.trim(),
        map_url: (input.map_url || "").trim(),
        cover_image_url: coverImageUrl,
        is_public: isPublic,
        is_demo: false,
        total_capacity: effectiveCapacity,
        tables_count: tablesCount,
        table_names: tableNames,
        table_capacity: tableCapacity,
        allow_multi_guest: allowMultiGuest,
        price_amd: priceAmd,
        service_fee_amd: serviceFeeAmd,
        payment_details: (input.payment_details || "").trim(),
        organizer_telegram: (input.organizer_telegram || "").trim(),
        schedule_items: input.schedule_items || [],
      })
      .select("*")
      .single();

    if (error || !created) {
      throw new Error(error?.message || "Չհաջողվեց ստեղծել իրադարձությունը");
    }

    let createdSlots: EventSlot[] = [];
    if (cleanSlots.length > 0) {
      const { data: insertedSlots } = await sb
        .from("slots")
        .insert(
          cleanSlots.map((s) => ({
            event_id: created.id,
            slot_label: s.slot_label,
            capacity: s.capacity,
          }))
        )
        .select("*");
      createdSlots = (insertedSlots || []) as EventSlot[];
    }

    return computeEventAvailability(created as PortalEvent, createdSlots, []);
  }

  const store = readLocalStore();
  const newEvent: PortalEvent = {
    id: crypto.randomUUID(),
    owner_id: input.owner_id || "local-organizer",
    organizer_id: input.organizer_id || null,
    manage_token: manageToken,
    manage_pin: managePin,
    slug,
    mode: input.mode,
    event_category: eventCategory,
    dress_code: dressCode,
    age_restriction: ageRestriction,
    theme_preset: themePreset,
    title: input.title.trim(),
    description: (input.description || "").trim(),
    event_date: new Date(input.event_date).toISOString(),
    location_name: input.location_name.trim(),
    map_url: (input.map_url || "").trim(),
    cover_image_url: coverImageUrl,
    is_public: isPublic,
    is_demo: false,
    total_capacity: effectiveCapacity,
    tables_count: tablesCount,
    table_names: tableNames,
    table_capacity: tableCapacity,
    allow_multi_guest: allowMultiGuest,
    price_amd: priceAmd,
    service_fee_amd: serviceFeeAmd,
    payment_details: (input.payment_details || "").trim(),
    organizer_telegram: (input.organizer_telegram || "").trim(),
    schedule_items: input.schedule_items || [],
    created_at: new Date().toISOString(),
  };

  const newSlots: EventSlot[] = cleanSlots.map((s) => ({
    id: crypto.randomUUID(),
    event_id: newEvent.id,
    slot_label: s.slot_label,
    capacity: s.capacity,
  }));

  store.events.unshift(newEvent);
  store.slots.push(...newSlots);
  writeLocalStore(store);

  return computeEventAvailability(newEvent, newSlots, []);
}

export async function deleteEvent(eventId: string): Promise<void> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    await pool.query("delete from public.events where id = $1", [eventId]);
    return;
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    await sb.from("events").delete().eq("id", eventId);
    return;
  }

  const store = readLocalStore();
  store.events = store.events.filter((e) => e.id !== eventId);
  store.slots = store.slots.filter((s) => s.event_id !== eventId);
  store.bookings_passes = store.bookings_passes.filter(
    (b) => b.event_id !== eventId
  );
  writeLocalStore(store);
}

export interface CreateBookingInput {
  event_slug: string;
  slot_id?: string | null;
  guest_name: string;
  companion_names?: string[];
  guest_contact?: string;
  guests_count: number;
  rsvp_status?: RsvpStatus;
  wish_text?: string;
}

export async function createBooking(input: CreateBookingInput): Promise<{
  booking: BookingPass;
  passes: BookingPass[];
  group_code: string;
  event: EventWithAvailability;
  total_amount_amd: number;
}> {
  const event = await getEventBySlug(input.event_slug);
  if (!event) {
    throw new Error("Հրավիրատոմսը կամ միջոցառումը չի գտնվել։");
  }

  const cleanGuestName = input.guest_name.trim();
  if (!cleanGuestName || cleanGuestName.length < 2) {
    throw new Error("Խնդրում ենք գրել Ձեր անունը և ազգանունը։");
  }

  const rsvpStatus: RsvpStatus =
    input.rsvp_status === "declined" ? "declined" : "attending";

  // Հեռախոսահամարի / Telegram-ի խիստ վալիդացիա և ֆորմատավորում
  const contactCheck = validateGuestContact(input.guest_contact || "", {
    required: event.mode === "ticket_slot" && rsvpStatus === "attending",
  });
  if (!contactCheck.valid) {
    throw new Error(contactCheck.error || "Անվավեր հեռախոսահամար կամ Telegram։");
  }

  const requestedCount =
    rsvpStatus === "declined"
      ? 1
      : Math.max(1, Math.min(20, Math.floor(input.guests_count || 1)));

  // 1 հոգանոց հրավերի խիստ ստուգում սերվերի մակարդակով
  if (
    event.allow_multi_guest === false &&
    rsvpStatus === "attending" &&
    (requestedCount > 1 ||
      (input.companion_names || []).some((n) => String(n || "").trim().length > 0))
  ) {
    throw new Error(
      "Այս հրավիրատոմսը 1 հոգանոց է․ թույլատրվում է ստանալ միայն 1 անցագիր։"
    );
  }

  let chosenSlotId: string | null = input.slot_id || null;

  if (event.mode === "ticket_slot" && rsvpStatus === "attending") {
    if (event.slots.length > 0) {
      const slot = event.slots.find((s) => s.id === chosenSlotId);
      if (!slot) {
        throw new Error("Խնդրում ենք ընտրել ժամային սլոթը։");
      }
      if (slot.remaining_count < requestedCount) {
        throw new Error(
          `Ընտրված ժամի համար մնացել է ընդամենը ${slot.remaining_count} ազատ տեղ։`
        );
      }
    } else if (event.remaining_count < requestedCount) {
      throw new Error(
        `Ցավոք, մնացել է ընդամենը ${event.remaining_count} ազատ տեղ։`
      );
    }
  } else {
    chosenSlotId = null;
  }

  const isPaidEvent =
    event.mode === "ticket_slot" &&
    rsvpStatus === "attending" &&
    event.price_amd > 0;

  const totalAmountAmd = isPaidEvent
    ? event.price_amd * requestedCount + (event.service_fee_amd || 0)
    : 0;

  const lockedUntil = isPaidEvent
    ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
    : null;

  const paymentStatus: PaymentStatus = isPaidEvent ? "pending" : "free";
  const passStatus: PassStatus =
    rsvpStatus === "declined"
      ? "pending"
      : isPaidEvent
      ? "pending"
      : "active";

  const groupCode = generateOrderCode();
  const createdAt = new Date().toISOString();

  const normalizedCompanions = Array.isArray(input.companion_names)
    ? input.companion_names.map((n) => String(n || "").trim().slice(0, 80))
    : [];
  const hasNamedCompanion = normalizedCompanions
    .slice(0, Math.max(0, requestedCount - 1))
    .some((n) => n.length >= 2);

  // 1 հյուր = 1 առանձին անհատական QR անցագիր (յուրաքանչյուրի իրական անունով)
  const rowsToCreate = Array.from({ length: requestedCount }, (_, idx) => {
    const guestIndex = idx + 1;
    const individualOrderCode =
      requestedCount > 1 ? `${groupCode}-${guestIndex}` : groupCode;
    const companionName =
      guestIndex >= 2 ? normalizedCompanions[guestIndex - 2] || "" : "";

    let individualName: string;
    if (requestedCount === 1) {
      individualName = cleanGuestName;
    } else if (guestIndex === 1) {
      individualName = hasNamedCompanion
        ? cleanGuestName
        : `${cleanGuestName} • Հյուր 1/${requestedCount}`;
    } else if (companionName.length >= 2) {
      individualName = companionName;
    } else {
      individualName = `${cleanGuestName} • Հյուր ${guestIndex}/${requestedCount}`;
    }

    return {
      event_id: event.id,
      slot_id: chosenSlotId,
      group_code: groupCode,
      guest_index: guestIndex,
      group_size: requestedCount,
      order_code: individualOrderCode,
      pass_code: generatePassCode(),
      guest_name: individualName,
      guest_contact: contactCheck.formatted,
      guests_count: 1,
      rsvp_status: rsvpStatus,
      wish_text: guestIndex === 1 ? (input.wish_text || "").trim() : "",
      table_number: null,
      seat_number: null,
      payment_status: paymentStatus,
      receipt_url: null,
      locked_until: lockedUntil,
      pass_status: passStatus,
      checked_in_at: null,
    };
  });

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const client = await pool.connect();
    try {
      await client.query("begin");
      // Տողի արգելափակում (FOR UPDATE)՝ միաժամանակյա ամրագրումների race condition-ը բացառելու համար
      await client.query(
        "select id from public.events where id = $1 for update",
        [event.id]
      );

      if (event.mode === "ticket_slot" && rsvpStatus === "attending") {
        const [slotsRes, bookingsRes] = await Promise.all([
          client.query("select * from public.slots where event_id = $1", [
            event.id,
          ]),
          client.query(
            "select * from public.bookings_passes where event_id = $1",
            [event.id]
          ),
        ]);
        const freshAvail = computeEventAvailability(
          event,
          slotsRes.rows.map(mapPgSlot),
          bookingsRes.rows.map(mapPgBooking)
        );

        if (chosenSlotId) {
          const freshSlot = freshAvail.slots.find((s) => s.id === chosenSlotId);
          if (!freshSlot || freshSlot.remaining_count < requestedCount) {
            throw new SeatConflictError(
              "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
            );
          }
        } else if (freshAvail.remaining_count < requestedCount) {
          throw new SeatConflictError(
            "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
          );
        }
      }

      const insertedPasses: BookingPass[] = [];
      for (const r of rowsToCreate) {
        const passId = crypto.randomUUID();
        const res = await client.query(
          `insert into public.bookings_passes (
            id, event_id, slot_id, group_code, guest_index, group_size,
            order_code, pass_code, guest_name, guest_contact, guests_count,
            rsvp_status, wish_text, table_number, seat_number,
            payment_status, receipt_url, locked_until, pass_status,
            checked_in_at, created_at
          ) values (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
          ) returning *`,
          [
            passId,
            r.event_id,
            r.slot_id,
            r.group_code,
            r.guest_index,
            r.group_size,
            r.order_code,
            r.pass_code,
            r.guest_name,
            r.guest_contact,
            r.guests_count,
            r.rsvp_status,
            r.wish_text,
            r.table_number,
            r.seat_number,
            r.payment_status,
            r.receipt_url,
            r.locked_until,
            r.pass_status,
            r.checked_in_at,
            createdAt,
          ]
        );
        insertedPasses.push(mapPgBooking(res.rows[0]));
      }

      await client.query("commit");
      const updatedEvent = (await getEventBySlug(input.event_slug)) || event;
      return {
        booking: insertedPasses[0],
        passes: insertedPasses,
        group_code: groupCode,
        event: updatedEvent,
        total_amount_amd: totalAmountAmd,
      };
    } catch (err) {
      await client.query("rollback").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: createdList, error } = await sb
      .from("bookings_passes")
      .insert(rowsToCreate)
      .select("*");

    if (error || !createdList || createdList.length === 0) {
      throw new Error(error?.message || "Չհաջողվեց պահպանել ամրագրումը։");
    }

    const sorted = (createdList as BookingPass[]).sort(
      (a, b) => (a.guest_index || 1) - (b.guest_index || 1)
    );
    const updatedEvent = (await getEventBySlug(input.event_slug)) || event;
    return {
      booking: sorted[0],
      passes: sorted,
      group_code: groupCode,
      event: updatedEvent,
      total_amount_amd: totalAmountAmd,
    };
  }

  const store = readLocalStore();
  const newPasses: BookingPass[] = rowsToCreate.map((r) => ({
    id: crypto.randomUUID(),
    ...r,
    created_at: createdAt,
  }));

  store.bookings_passes.unshift(...[...newPasses].reverse());
  writeLocalStore(store);

  const updatedEvent = (await getEventBySlug(input.event_slug)) || event;
  return {
    booking: newPasses[0],
    passes: newPasses,
    group_code: groupCode,
    event: updatedEvent,
    total_amount_amd: totalAmountAmd,
  };
}

export async function uploadReceiptFile(
  fileName: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  // 1. Cloudinary ամպային պահոց (եթե կարգավորված է .env-ում)
  const cloudinaryUrl = await uploadReceiptToCloudinary(
    uniqueName,
    buffer,
    contentType
  );
  if (cloudinaryUrl) {
    return cloudinaryUrl;
  }

  // 2. Cloud PostgreSQL (Neon / Netlify DB) receipt_files պահոց (serverless-անվտանգ)
  if (isPostgresConfigured()) {
    return savePostgresReceiptFile(uniqueName, buffer, contentType);
  }

  // 3. Supabase Storage
  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { error } = await sb.storage
      .from("receipts")
      .upload(uniqueName, buffer, {
        contentType: contentType || "image/jpeg",
        upsert: false,
      });

    if (!error) {
      const { data } = sb.storage.from("receipts").getPublicUrl(uniqueName);
      if (data?.publicUrl) return data.publicUrl;
    } else {
      console.error("Supabase storage upload failed, falling back to local:", error);
    }
  }

  return saveLocalReceiptFile(uniqueName, buffer);
}

export async function markBookingPaymentSubmitted(
  bookingId: string,
  receiptUrl: string | null
): Promise<{
  booking: BookingPass;
  event: PortalEvent;
  slotLabel: string | null;
  groupSize: number;
  groupCode: string;
  totalAmountAmd: number;
} | null> {
  // Երբ հյուրը սեղմում է «Վճարել եմ», թարմացնում ենք տվյալ պատվերի (group_code) ԲՈԼՈՐ անհատական անցագրերը միասին
  const extendedLock = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const existRes = await pool.query(
      "select * from public.bookings_passes where id = $1 limit 1",
      [bookingId]
    );
    if (existRes.rows.length === 0) return null;
    const existing = mapPgBooking(existRes.rows[0]);

    const evRes = await pool.query(
      "select * from public.events where id = $1 limit 1",
      [existing.event_id]
    );
    if (evRes.rows.length === 0) return null;
    const event = mapPgEvent(evRes.rows[0]);

    if (event.price_amd > 0 && !receiptUrl && !existing.receipt_url) {
      throw new Error(
        "Վճարովի միջոցառման համար պարտադիր է կցել վճարման անդորրագիրը (JPG, PNG կամ PDF՝ մինչև 5 ՄԲ)։"
      );
    }

    const groupCode = existing.group_code || existing.order_code;
    const sibRes = await pool.query(
      "select * from public.bookings_passes where event_id = $1 and group_code = $2",
      [existing.event_id, groupCode]
    );
    const groupPasses =
      sibRes.rows.length > 0 ? sibRes.rows.map(mapPgBooking) : [existing];
    const groupSize = groupPasses.reduce((sum, b) => sum + b.guests_count, 0);

    const isExpired =
      existing.payment_status === "pending" &&
      existing.locked_until &&
      new Date(existing.locked_until).getTime() <= Date.now();

    if (isExpired) {
      const eventWithAvail = await getEventBySlug(event.slug);
      const remaining = existing.slot_id
        ? eventWithAvail?.slots.find((s) => s.id === existing.slot_id)
            ?.remaining_count ?? 0
        : eventWithAvail?.remaining_count ?? 0;

      if (remaining < groupSize) {
        throw new Error(
          "Ցավոք, 15 րոպեանոց սառեցումն ավարտվել է, և այդ տեղերն արդեն զբաղված են։ Խնդրում ենք նորից ընտրել ազատ տեղ։"
        );
      }
    }

    const idsToUpdate = groupPasses.map((p) => p.id);
    const updRes = await pool.query(
      `update public.bookings_passes
       set receipt_url = coalesce($1, receipt_url),
           locked_until = $2,
           payment_status = 'pending'
       where id = any($3::text[])
       returning *`,
      [receiptUrl, extendedLock, idsToUpdate]
    );
    const updatedList = updRes.rows.map(mapPgBooking);
    const primary =
      updatedList.find((p) => p.id === bookingId) || updatedList[0];

    const slotRes = primary.slot_id
      ? await pool.query("select * from public.slots where id = $1 limit 1", [
          primary.slot_id,
        ])
      : null;
    const slotLabel = slotRes?.rows[0]
      ? mapPgSlot(slotRes.rows[0]).slot_label
      : null;

    const totalAmountAmd =
      event.price_amd * groupSize + (event.service_fee_amd || 0);

    return {
      booking: primary,
      event,
      slotLabel,
      groupSize,
      groupCode,
      totalAmountAmd,
    };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: existing } = await sb
      .from("bookings_passes")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    if (!existing) return null;

    const { data: event } = await sb
      .from("events")
      .select("*")
      .eq("id", existing.event_id)
      .maybeSingle();

    if (!event) return null;

    if (event.price_amd > 0 && !receiptUrl && !existing.receipt_url) {
      throw new Error(
        "Վճարովի միջոցառման համար պարտադիր է կցել վճարման անդորրագիրը (JPG, PNG կամ PDF՝ մինչև 5 ՄԲ)։"
      );
    }

    const groupCode = existing.group_code || existing.order_code;
    const { data: siblings } = await sb
      .from("bookings_passes")
      .select("*")
      .eq("event_id", existing.event_id)
      .eq("group_code", groupCode);

    const groupPasses = (
      siblings && siblings.length > 0 ? siblings : [existing]
    ) as BookingPass[];
    const groupSize = groupPasses.reduce((sum, b) => sum + b.guests_count, 0);

    const isExpired =
      existing.payment_status === "pending" &&
      existing.locked_until &&
      new Date(existing.locked_until).getTime() <= Date.now();

    if (isExpired) {
      const eventWithAvail = await getEventBySlug(event.slug);
      const remaining = existing.slot_id
        ? eventWithAvail?.slots.find((s) => s.id === existing.slot_id)
            ?.remaining_count ?? 0
        : eventWithAvail?.remaining_count ?? 0;

      if (remaining < groupSize) {
        throw new Error(
          "Ցավոք, 15 րոպեանոց սառեցումն ավարտվել է, և այդ տեղերն արդեն զբաղված են։ Խնդրում ենք նորից ընտրել ազատ տեղ։"
        );
      }
    }

    const idsToUpdate = groupPasses.map((p) => p.id);
    const { data: updatedList, error } = await sb
      .from("bookings_passes")
      .update({
        receipt_url: receiptUrl ?? existing.receipt_url,
        locked_until: extendedLock,
        payment_status: "pending",
      })
      .in("id", idsToUpdate)
      .select("*");

    if (error || !updatedList || updatedList.length === 0) return null;

    const primary =
      (updatedList as BookingPass[]).find((p) => p.id === bookingId) ||
      (updatedList[0] as BookingPass);

    const { data: slot } = primary.slot_id
      ? await sb.from("slots").select("*").eq("id", primary.slot_id).maybeSingle()
      : { data: null };

    const totalAmountAmd =
      event.price_amd * groupSize + (event.service_fee_amd || 0);

    return {
      booking: primary,
      event: event as PortalEvent,
      slotLabel: slot?.slot_label || null,
      groupSize,
      groupCode,
      totalAmountAmd,
    };
  }

  const store = readLocalStore();
  const existing = store.bookings_passes.find((b) => b.id === bookingId);
  if (!existing) return null;

  const event = store.events.find((e) => e.id === existing.event_id);
  if (!event) return null;

  if (event.price_amd > 0 && !receiptUrl && !existing.receipt_url) {
    throw new Error(
      "Վճարովի միջոցառման համար պարտադիր է կցել վճարման անդորրագիրը (JPG, PNG կամ PDF՝ մինչև 5 ՄԲ)։"
    );
  }

  const groupCode = existing.group_code || existing.order_code;
  const siblingIndices = store.bookings_passes
    .map((b, i) => ({ b, i }))
    .filter(
      ({ b }) =>
        b.event_id === existing.event_id &&
        (b.group_code || b.order_code) === groupCode
    );
  const groupSize = siblingIndices.reduce(
    (sum, { b }) => sum + b.guests_count,
    0
  );

  const isExpired =
    existing.payment_status === "pending" &&
    existing.locked_until &&
    new Date(existing.locked_until).getTime() <= Date.now();

  if (isExpired) {
    const avail = computeEventAvailability(
      event,
      store.slots.filter((s) => s.event_id === event.id),
      store.bookings_passes.filter((b) => b.event_id === event.id)
    );
    const remaining = existing.slot_id
      ? avail.slots.find((s) => s.id === existing.slot_id)?.remaining_count ?? 0
      : avail.remaining_count;

    if (remaining < groupSize) {
      throw new Error(
        "Ցավոք, 15 րոպեանոց սառեցումն ավարտվել է, և այդ տեղերն արդեն զբաղված են։ Խնդրում ենք նորից ընտրել ազատ տեղ։"
      );
    }
  }

  for (const { i, b } of siblingIndices) {
    store.bookings_passes[i] = {
      ...b,
      receipt_url: receiptUrl ?? b.receipt_url,
      locked_until: extendedLock,
      payment_status: "pending",
    };
  }
  writeLocalStore(store);

  const updated =
    store.bookings_passes.find((b) => b.id === bookingId) || existing;

  const slot = updated.slot_id
    ? store.slots.find((s) => s.id === updated.slot_id)
    : null;
  const totalAmountAmd =
    event.price_amd * groupSize + (event.service_fee_amd || 0);

  return {
    booking: updated,
    event,
    slotLabel: slot?.slot_label || null,
    groupSize,
    groupCode,
    totalAmountAmd,
  };
}

export async function deleteBooking(bookingId: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const res = await pool.query(
      "delete from public.bookings_passes where id = $1",
      [bookingId]
    );
    return (res.rowCount ?? 0) > 0;
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { error } = await sb
      .from("bookings_passes")
      .delete()
      .eq("id", bookingId);
    return !error;
  }

  const store = readLocalStore();
  const before = store.bookings_passes.length;
  store.bookings_passes = store.bookings_passes.filter(
    (b) => b.id !== bookingId
  );
  if (store.bookings_passes.length === before) return false;
  writeLocalStore(store);
  return true;
}

function mapBookingToPublicPassItem(
  booking: BookingPass,
  slotLabel: string | null,
  includeSeating = false
): PublicPassItem {
  // ԿԱՐԵՎՈՐ — guest_contact դաշտը ԵՐԲԵՔ չի ուղարկվում հանրային անցագրում։
  // Սեղանի և աթոռի տվյալները ուղարկվում են ՄԻԱՅՆ վերադարձող հյուրի հրավիրատոմսի դիտման համար։
  const item: PublicPassItem = {
    id: booking.id,
    group_code: booking.group_code || booking.order_code,
    guest_index: booking.guest_index || 1,
    group_size: booking.group_size || 1,
    order_code: booking.order_code,
    pass_code: booking.pass_code,
    guest_name: booking.guest_name,
    guests_count: booking.guests_count,
    rsvp_status: booking.rsvp_status,
    wish_text: booking.wish_text,
    payment_status: booking.payment_status,
    locked_until: booking.locked_until,
    pass_status: booking.pass_status,
    checked_in_at: booking.checked_in_at,
    slot_label: slotLabel,
  };
  if (includeSeating) {
    item.table_number = booking.table_number ?? null;
    item.seat_number = booking.seat_number ?? null;
  }
  return item;
}

export async function getPublicPassByCode(
  passCode: string,
  options?: { includeSeating?: boolean }
): Promise<PublicPassView | null> {
  const includeSeating = Boolean(options?.includeSeating);
  const normalized = passCode.trim().toUpperCase();

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const bkRes = await pool.query(
      "select * from public.bookings_passes where upper(pass_code) = $1 limit 1",
      [normalized]
    );
    if (bkRes.rows.length === 0) return null;
    const booking = mapPgBooking(bkRes.rows[0]);

    const groupCode = booking.group_code || booking.order_code;
    const [evRes, slotRes, sibRes] = await Promise.all([
      pool.query("select * from public.events where id = $1 limit 1", [
        booking.event_id,
      ]),
      booking.slot_id
        ? pool.query("select * from public.slots where id = $1 limit 1", [
            booking.slot_id,
          ])
        : Promise.resolve({ rows: [] }),
      pool.query(
        "select * from public.bookings_passes where event_id = $1 and group_code = $2 order by guest_index asc",
        [booking.event_id, groupCode]
      ),
    ]);

    if (evRes.rows.length === 0) return null;
    const event = mapPgEvent(evRes.rows[0]);
    const slotLabel = slotRes.rows[0]
      ? mapPgSlot(slotRes.rows[0]).slot_label
      : null;
    const siblingList =
      sibRes.rows.length > 0 ? sibRes.rows.map(mapPgBooking) : [booking];

    const primaryItem = mapBookingToPublicPassItem(
      booking,
      slotLabel,
      includeSeating
    );
    const siblingItems = siblingList.map((b) =>
      mapBookingToPublicPassItem(b, slotLabel, includeSeating)
    );

    return {
      ...primaryItem,
      sibling_passes: siblingItems,
      event: {
        id: event.id,
        slug: event.slug,
        mode: event.mode,
        theme_preset: event.theme_preset,
        title: event.title,
        event_date: event.event_date,
        location_name: event.location_name,
        map_url: event.map_url,
        price_amd: event.price_amd,
        service_fee_amd: event.service_fee_amd,
      },
    };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: booking } = await sb
      .from("bookings_passes")
      .select("*")
      .eq("pass_code", normalized)
      .maybeSingle();

    if (!booking) return null;

    const groupCode = booking.group_code || booking.order_code;
    const [{ data: event }, { data: slot }, { data: siblings }] =
      await Promise.all([
        sb.from("events").select("*").eq("id", booking.event_id).maybeSingle(),
        booking.slot_id
          ? sb.from("slots").select("*").eq("id", booking.slot_id).maybeSingle()
          : Promise.resolve({ data: null }),
        sb
          .from("bookings_passes")
          .select("*")
          .eq("event_id", booking.event_id)
          .eq("group_code", groupCode)
          .order("guest_index", { ascending: true }),
      ]);

    if (!event) return null;
    const slotLabel = slot?.slot_label || null;
    const siblingList = (
      siblings && siblings.length > 0 ? siblings : [booking]
    ) as BookingPass[];

    const primaryItem = mapBookingToPublicPassItem(
      booking as BookingPass,
      slotLabel,
      includeSeating
    );
    const siblingItems = siblingList.map((b) =>
      mapBookingToPublicPassItem(b, slotLabel, includeSeating)
    );

    return {
      ...primaryItem,
      sibling_passes: siblingItems,
      event: {
        id: event.id,
        slug: event.slug,
        mode: event.mode,
        theme_preset: event.theme_preset,
        title: event.title,
        event_date: event.event_date,
        location_name: event.location_name,
        map_url: event.map_url,
        price_amd: event.price_amd,
        service_fee_amd: event.service_fee_amd,
      },
    };
  }

  const store = readLocalStore();
  const booking = store.bookings_passes.find(
    (b) => b.pass_code.toUpperCase() === normalized
  );
  if (!booking) return null;

  const event = store.events.find((e) => e.id === booking.event_id);
  if (!event) return null;

  const slot = booking.slot_id
    ? store.slots.find((s) => s.id === booking.slot_id)
    : null;
  const slotLabel = slot?.slot_label || null;

  const groupCode = booking.group_code || booking.order_code;
  const siblingList = store.bookings_passes
    .filter(
      (b) =>
        b.event_id === booking.event_id &&
        (b.group_code || b.order_code) === groupCode
    )
    .sort((a, b) => (a.guest_index || 1) - (b.guest_index || 1));

  const primaryItem = mapBookingToPublicPassItem(
    booking,
    slotLabel,
    includeSeating
  );
  const siblingItems = (siblingList.length > 0 ? siblingList : [booking]).map(
    (b) => mapBookingToPublicPassItem(b, slotLabel, includeSeating)
  );

  return {
    ...primaryItem,
    sibling_passes: siblingItems,
    event: {
      id: event.id,
      slug: event.slug,
      mode: event.mode,
      theme_preset: event.theme_preset,
      title: event.title,
      event_date: event.event_date,
      location_name: event.location_name,
      map_url: event.map_url,
      price_amd: event.price_amd,
      service_fee_amd: event.service_fee_amd,
    },
  };
}

export async function listAdminBookings(
  eventId?: string
): Promise<AdminBookingView[]> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const [bkRes, evRes, slRes] = await Promise.all([
      eventId
        ? pool.query(
            "select * from public.bookings_passes where event_id = $1 order by created_at desc",
            [eventId]
          )
        : pool.query(
            "select * from public.bookings_passes order by created_at desc"
          ),
      pool.query("select * from public.events"),
      pool.query("select * from public.slots"),
    ]);

    const eventMap = new Map(
      evRes.rows.map(mapPgEvent).map((e) => [e.id, e])
    );
    const slotMap = new Map(slRes.rows.map(mapPgSlot).map((s) => [s.id, s]));

    return bkRes.rows.map(mapPgBooking).map((b) => {
      const ev = eventMap.get(b.event_id);
      const sl = b.slot_id ? slotMap.get(b.slot_id) : null;
      const totalAmount = ev
        ? ev.price_amd > 0
          ? ev.price_amd * b.guests_count + (ev.service_fee_amd || 0)
          : 0
        : 0;
      return {
        ...b,
        event_title: ev?.title || "Անհայտ միջոցառում",
        event_mode: ev?.mode || "invitation",
        event_slug: ev?.slug || "",
        slot_label: sl?.slot_label || null,
        total_amount_amd: totalAmount,
      };
    });
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    let query = sb
      .from("bookings_passes")
      .select("*")
      .order("created_at", { ascending: false });

    if (eventId) {
      query = query.eq("event_id", eventId);
    }

    const [{ data: bookings }, { data: events }, { data: slots }] =
      await Promise.all([
        query,
        sb.from("events").select("*"),
        sb.from("slots").select("*"),
      ]);

    const eventMap = new Map(
      ((events || []) as PortalEvent[]).map((e) => [e.id, e])
    );
    const slotMap = new Map(
      ((slots || []) as EventSlot[]).map((s) => [s.id, s])
    );

    return ((bookings || []) as BookingPass[]).map((b) => {
      const ev = eventMap.get(b.event_id);
      const sl = b.slot_id ? slotMap.get(b.slot_id) : null;
      const totalAmount = ev
        ? ev.price_amd > 0
          ? ev.price_amd * b.guests_count + (ev.service_fee_amd || 0)
          : 0
        : 0;
      return {
        ...b,
        event_title: ev?.title || "Անհայտ միջոցառում",
        event_mode: ev?.mode || "invitation",
        event_slug: ev?.slug || "",
        slot_label: sl?.slot_label || null,
        total_amount_amd: totalAmount,
      };
    });
  }

  const store = readLocalStore();
  const eventMap = new Map(store.events.map((e) => [e.id, e]));
  const slotMap = new Map(store.slots.map((s) => [s.id, s]));

  const filtered = eventId
    ? store.bookings_passes.filter((b) => b.event_id === eventId)
    : store.bookings_passes;

  return [...filtered]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .map((b) => {
      const ev = eventMap.get(b.event_id);
      const sl = b.slot_id ? slotMap.get(b.slot_id) : null;
      const totalAmount = ev
        ? ev.price_amd > 0
          ? ev.price_amd * b.guests_count + (ev.service_fee_amd || 0)
          : 0
        : 0;
      return {
        ...b,
        event_title: ev?.title || "Անհայտ միջոցառում",
        event_mode: ev?.mode || "invitation",
        event_slug: ev?.slug || "",
        slot_label: sl?.slot_label || null,
        total_amount_amd: totalAmount,
      };
    });
}

export class SeatConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SeatConflictError";
  }
}

function normalizeSeatNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^Աթոռ\s*(№|#)?\s*/i, "")
    .replace(/^(№|#)\s*/, "")
    .trim();
  return cleaned || null;
}

function isBookingSeatActive(b: BookingPass): boolean {
  if (b.rsvp_status !== "attending") return false;
  if (b.payment_status === "rejected") return false;
  if (
    b.payment_status === "pending" &&
    b.locked_until &&
    new Date(b.locked_until).getTime() <= Date.now()
  ) {
    return false;
  }
  return true;
}

function formatArmenianOrdinal(raw: string): string {
  const digits = raw.match(/\d+/)?.[0];
  if (!digits) return raw;
  return digits === "1" ? "1-ին" : `${digits}-րդ`;
}

export function buildCheckInWelcomeMessage(
  guestName: string,
  tableNumber?: string | null,
  seatNumber?: string | null
): string {
  const cleanTable = tableNumber?.trim() || "";
  const cleanSeat = normalizeSeatNumber(seatNumber);

  if (cleanTable && cleanSeat) {
    const tableNum = cleanTable.match(/\d+/)?.[0];
    const tablePart = tableNum
      ? `${formatArmenianOrdinal(tableNum)} սեղան`
      : cleanTable;
    const seatPart = `${formatArmenianOrdinal(cleanSeat)} աթոռ`;
    return `Բարի գալուստ, ${guestName} • Ձեր տեղը՝ ${tablePart}, ${seatPart}`;
  }

  if (cleanTable) {
    const tableNum = cleanTable.match(/\d+/)?.[0];
    const tablePart = tableNum
      ? `${formatArmenianOrdinal(tableNum)} սեղան`
      : cleanTable;
    return `Բարի գալուստ, ${guestName} • Ձեր տեղը՝ ${tablePart}`;
  }

  return `Բարի գալուստ, ${guestName} • Տեղը դեռ նշանակված չէ`;
}

export async function updateBookingDecisionOrTable(
  bookingId: string,
  payload: {
    action?: "approve" | "reject";
    table_number?: string | null;
    seat_number?: string | null;
  }
): Promise<BookingPass | null> {
  const seatUpdate: Partial<BookingPass> = {};
  const paymentUpdate: Partial<BookingPass> = {};

  if (payload.table_number !== undefined) {
    const nextTable = payload.table_number?.trim() || null;
    seatUpdate.table_number = nextTable;
    // Եթե սեղանը հանվում է, աթոռի համարն էլ ավտոմատ մաքրվում է
    if (!nextTable && payload.seat_number === undefined) {
      seatUpdate.seat_number = null;
    }
  }

  if (payload.seat_number !== undefined) {
    seatUpdate.seat_number = normalizeSeatNumber(payload.seat_number);
  }

  if (payload.action === "approve") {
    paymentUpdate.payment_status = "paid";
    paymentUpdate.pass_status = "active";
  } else if (payload.action === "reject") {
    paymentUpdate.payment_status = "rejected";
    paymentUpdate.pass_status = "pending";
    paymentUpdate.locked_until = null;
  }

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const client = await pool.connect();
    try {
      await client.query("begin");
      const existRes = await client.query(
        "select * from public.bookings_passes where id = $1 limit 1 for update",
        [bookingId]
      );
      if (existRes.rows.length === 0) {
        await client.query("rollback");
        return null;
      }
      const existingBooking = mapPgBooking(existRes.rows[0]);

      // Տրանզակցիոն կողպեք միջոցառման տողի վրա՝ միաժամանակյա նստեցման race condition-ը բացառելու համար
      await client.query(
        "select id from public.events where id = $1 for update",
        [existingBooking.event_id]
      );

      const effectiveTable =
        seatUpdate.table_number !== undefined
          ? seatUpdate.table_number
          : existingBooking.table_number;
      const effectiveSeat =
        seatUpdate.seat_number !== undefined
          ? seatUpdate.seat_number
          : effectiveTable
          ? existingBooking.seat_number || null
          : null;

      if (seatUpdate.table_number !== undefined && !effectiveTable) {
        seatUpdate.seat_number = null;
      }

      if (effectiveTable && effectiveSeat) {
        const conflictRes = await client.query(
          `select * from public.bookings_passes
           where event_id = $1 and table_number = $2 and seat_number = $3 and id <> $4`,
          [existingBooking.event_id, effectiveTable, effectiveSeat, bookingId]
        );
        const conflict = conflictRes.rows
          .map(mapPgBooking)
          .find((row) => isBookingSeatActive(row));
        if (conflict) {
          throw new SeatConflictError(
            "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
          );
        }
      }

      if (Object.keys(paymentUpdate).length > 0) {
        const groupCode = existingBooking.group_code || existingBooking.order_code;
        if (payload.action === "approve") {
          await client.query(
            `update public.bookings_passes
             set payment_status = 'paid', pass_status = 'active'
             where event_id = $1 and group_code = $2`,
            [existingBooking.event_id, groupCode]
          );
        } else if (payload.action === "reject") {
          await client.query(
            `update public.bookings_passes
             set payment_status = 'rejected', pass_status = 'pending', locked_until = null
             where event_id = $1 and group_code = $2`,
            [existingBooking.event_id, groupCode]
          );
        }
      }

      if (Object.keys(seatUpdate).length > 0) {
        await client.query(
          `update public.bookings_passes
           set table_number = $1, seat_number = $2
           where id = $3`,
          [effectiveTable ?? null, effectiveSeat ?? null, bookingId]
        );
      }

      const freshRes = await client.query(
        "select * from public.bookings_passes where id = $1 limit 1",
        [bookingId]
      );
      await client.query("commit");
      return freshRes.rows[0] ? mapPgBooking(freshRes.rows[0]) : null;
    } catch (err) {
      await client.query("rollback").catch(() => {});
      if (err instanceof SeatConflictError) throw err;
      const pgErr = err as { code?: string };
      if (pgErr?.code === "23505") {
        throw new SeatConflictError(
          "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
        );
      }
      throw err;
    } finally {
      client.release();
    }
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: existing } = await sb
      .from("bookings_passes")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    if (!existing) return null;

    const existingBooking = existing as BookingPass;
    const effectiveTable =
      seatUpdate.table_number !== undefined
        ? seatUpdate.table_number
        : existingBooking.table_number;
    const effectiveSeat =
      seatUpdate.seat_number !== undefined
        ? seatUpdate.seat_number
        : effectiveTable
        ? existingBooking.seat_number || null
        : null;

    if (seatUpdate.table_number !== undefined && !effectiveTable) {
      seatUpdate.seat_number = null;
    }

    // Ստուգում՝ նույն սեղանի նույն աթոռը չլինի նշանակված մեկ այլ հյուրի
    if (effectiveTable && effectiveSeat) {
      const { data: sameTableRows } = await sb
        .from("bookings_passes")
        .select("*")
        .eq("event_id", existingBooking.event_id)
        .eq("table_number", effectiveTable)
        .eq("seat_number", effectiveSeat)
        .neq("id", bookingId);

      const conflict = ((sameTableRows || []) as BookingPass[]).find((row) =>
        isBookingSeatActive(row)
      );
      if (conflict) {
        throw new SeatConflictError(
          "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
        );
      }
    }

    // Վճարման հաստատումը/մերժումը կիրառվում է տվյալ պատվերի (group_code) ԲՈԼՈՐ անցագրերի վրա
    if (Object.keys(paymentUpdate).length > 0) {
      const groupCode = existingBooking.group_code || existingBooking.order_code;
      await sb
        .from("bookings_passes")
        .update(paymentUpdate)
        .eq("event_id", existingBooking.event_id)
        .eq("group_code", groupCode);
    }

    if (Object.keys(seatUpdate).length > 0) {
      const { error: seatErr } = await sb
        .from("bookings_passes")
        .update(seatUpdate)
        .eq("id", bookingId);
      if (seatErr?.code === "23505") {
        throw new SeatConflictError(
          "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
        );
      }
    }

    const { data: fresh } = await sb
      .from("bookings_passes")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();
    return (fresh as BookingPass) || null;
  }

  const store = readLocalStore();
  const idx = store.bookings_passes.findIndex((b) => b.id === bookingId);
  if (idx === -1) return null;

  const target = store.bookings_passes[idx];
  const groupCode = target.group_code || target.order_code;

  const effectiveTable =
    seatUpdate.table_number !== undefined
      ? seatUpdate.table_number
      : target.table_number;
  const effectiveSeat =
    seatUpdate.seat_number !== undefined
      ? seatUpdate.seat_number
      : effectiveTable
      ? target.seat_number || null
      : null;

  if (seatUpdate.table_number !== undefined && !effectiveTable) {
    seatUpdate.seat_number = null;
  }

  // Ստուգում՝ նույն սեղանի նույն աթոռը չլինի նշանակված մեկ այլ հյուրի
  if (effectiveTable && effectiveSeat) {
    const conflict = store.bookings_passes.find(
      (b) =>
        b.id !== bookingId &&
        b.event_id === target.event_id &&
        isBookingSeatActive(b) &&
        (b.table_number || "").trim() === effectiveTable &&
        normalizeSeatNumber(b.seat_number) === effectiveSeat
    );
    if (conflict) {
      throw new SeatConflictError(
        "Այս տեղը հենց նոր զբաղեցվեց, ընտրեք այլ տեղ"
      );
    }
  }

  // Վճարման որոշումը տարածվում է նույն պատվերի բոլոր անհատական անցագրերի վրա
  if (Object.keys(paymentUpdate).length > 0) {
    for (let i = 0; i < store.bookings_passes.length; i++) {
      const b = store.bookings_passes[i];
      if (
        b.event_id === target.event_id &&
        (b.group_code || b.order_code) === groupCode
      ) {
        store.bookings_passes[i] = { ...b, ...paymentUpdate };
      }
    }
  }

  // Սեղանի և աթոռի նշանակումը կիրառվում է կոնկրետ այս անհատական անցագրի վրա
  if (Object.keys(seatUpdate).length > 0) {
    store.bookings_passes[idx] = {
      ...store.bookings_passes[idx],
      ...seatUpdate,
    };
  }

  writeLocalStore(store);
  return store.bookings_passes[idx];
}

export interface CheckInResult {
  status: "valid" | "already_used" | "pending" | "rejected" | "not_found";
  message: string;
  guest_name?: string;
  guests_count?: number;
  table_number?: string | null;
  seat_number?: string | null;
  event_title?: string;
  slot_label?: string | null;
  order_code?: string;
  checked_in_at?: string | null;
}

function extractPassCodeFromRawInput(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/p\/([A-Za-z0-9_-]+)/i);
  if (match && match[1]) {
    return match[1].toUpperCase();
  }
  return trimmed.replace(/^#/, "").toUpperCase();
}

export async function verifyAndCheckInPass(
  rawCode: string,
  allowedEventIds?: string[]
): Promise<CheckInResult> {
  const code = extractPassCodeFromRawInput(rawCode);
  if (!code) {
    return {
      status: "not_found",
      message: "Անցագրի կոդը դատարկ է։",
    };
  }

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const bkRes = await pool.query(
      `select * from public.bookings_passes
       where upper(pass_code) = $1 or upper(order_code) = $1
       limit 1`,
      [code]
    );
    if (bkRes.rows.length === 0) {
      return {
        status: "not_found",
        message: "Անցագիրը չի գտնվել համակարգում։",
      };
    }

    const booking = mapPgBooking(bkRes.rows[0]);
    if (allowedEventIds && !allowedEventIds.includes(booking.event_id)) {
      return {
        status: "rejected",
        message: "Այս անցագիրը այլ միջոցառման է պատկանում",
      };
    }

    const [evRes, slotRes] = await Promise.all([
      pool.query("select * from public.events where id = $1 limit 1", [
        booking.event_id,
      ]),
      booking.slot_id
        ? pool.query("select * from public.slots where id = $1 limit 1", [
            booking.slot_id,
          ])
        : Promise.resolve({ rows: [] }),
    ]);
    const event = evRes.rows[0] ? mapPgEvent(evRes.rows[0]) : null;
    const slotLabel = slotRes.rows[0]
      ? mapPgSlot(slotRes.rows[0]).slot_label
      : null;

    if (booking.pass_status === "used") {
      return {
        status: "already_used",
        message: "Այս անցագիրն արդեն օգտագործված է",
        guest_name: booking.guest_name,
        guests_count: booking.guests_count,
        table_number: booking.table_number,
        seat_number: booking.seat_number || null,
        event_title: event?.title,
        slot_label: slotLabel,
        order_code: booking.order_code,
        checked_in_at: booking.checked_in_at,
      };
    }

    if (
      booking.payment_status === "rejected" ||
      booking.rsvp_status === "declined"
    ) {
      return {
        status: "rejected",
        message: "Անցագիրը մերժված կամ չեղարկված է",
        guest_name: booking.guest_name,
        event_title: event?.title,
        order_code: booking.order_code,
      };
    }

    if (booking.pass_status !== "active" || booking.payment_status === "pending") {
      return {
        status: "pending",
        message: "Վճարումը դեռ հաստատված չէ",
        guest_name: booking.guest_name,
        event_title: event?.title,
        order_code: booking.order_code,
      };
    }

    const nowIso = new Date().toISOString();
    await pool.query(
      "update public.bookings_passes set pass_status = 'used', checked_in_at = $1 where id = $2",
      [nowIso, booking.id]
    );

    return {
      status: "valid",
      message: buildCheckInWelcomeMessage(
        booking.guest_name,
        booking.table_number,
        booking.seat_number
      ),
      guest_name: booking.guest_name,
      guests_count: booking.guests_count,
      table_number: booking.table_number,
      seat_number: booking.seat_number || null,
      event_title: event?.title,
      slot_label: slotLabel,
      order_code: booking.order_code,
      checked_in_at: nowIso,
    };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: booking } = await sb
      .from("bookings_passes")
      .select("*")
      .or(`pass_code.ilike.${code},order_code.ilike.${code}`)
      .maybeSingle();

    if (!booking) {
      return {
        status: "not_found",
        message: "Անցագիրը չի գտնվել համակարգում։",
      };
    }

    if (allowedEventIds && !allowedEventIds.includes(booking.event_id)) {
      return {
        status: "rejected",
        message: "Այս անցագիրը այլ միջոցառման է պատկանում",
      };
    }

    const [{ data: event }, { data: slot }] = await Promise.all([
      sb.from("events").select("*").eq("id", booking.event_id).maybeSingle(),
      booking.slot_id
        ? sb.from("slots").select("*").eq("id", booking.slot_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (booking.pass_status === "used") {
      return {
        status: "already_used",
        message: "Այս անցագիրն արդեն օգտագործված է",
        guest_name: booking.guest_name,
        guests_count: booking.guests_count,
        table_number: booking.table_number,
        seat_number: booking.seat_number || null,
        event_title: event?.title,
        slot_label: slot?.slot_label || null,
        order_code: booking.order_code,
        checked_in_at: booking.checked_in_at,
      };
    }

    if (booking.payment_status === "rejected" || booking.rsvp_status === "declined") {
      return {
        status: "rejected",
        message: "Անցագիրը մերժված կամ չեղարկված է",
        guest_name: booking.guest_name,
        event_title: event?.title,
        order_code: booking.order_code,
      };
    }

    if (booking.pass_status !== "active" || booking.payment_status === "pending") {
      return {
        status: "pending",
        message: "Վճարումը դեռ հաստատված չէ",
        guest_name: booking.guest_name,
        event_title: event?.title,
        order_code: booking.order_code,
      };
    }

    const nowIso = new Date().toISOString();
    await sb
      .from("bookings_passes")
      .update({ pass_status: "used", checked_in_at: nowIso })
      .eq("id", booking.id);

    return {
      status: "valid",
      message: buildCheckInWelcomeMessage(
        booking.guest_name,
        booking.table_number,
        booking.seat_number
      ),
      guest_name: booking.guest_name,
      guests_count: booking.guests_count,
      table_number: booking.table_number,
      seat_number: booking.seat_number || null,
      event_title: event?.title,
      slot_label: slot?.slot_label || null,
      order_code: booking.order_code,
      checked_in_at: nowIso,
    };
  }

  const store = readLocalStore();
  const idx = store.bookings_passes.findIndex(
    (b) =>
      b.pass_code.toUpperCase() === code || b.order_code.toUpperCase() === code
  );

  if (idx === -1) {
    return {
      status: "not_found",
      message: "Անցագիրը չի գտնվել համակարգում։",
    };
  }

  const booking = store.bookings_passes[idx];
  if (allowedEventIds && !allowedEventIds.includes(booking.event_id)) {
    return {
      status: "rejected",
      message: "Այս անցագիրը այլ միջոցառման է պատկանում",
    };
  }

  const event = store.events.find((e) => e.id === booking.event_id);
  const slot = booking.slot_id
    ? store.slots.find((s) => s.id === booking.slot_id)
    : null;

  if (booking.pass_status === "used") {
    return {
      status: "already_used",
      message: "Այս անցագիրն արդեն օգտագործված է",
      guest_name: booking.guest_name,
      guests_count: booking.guests_count,
      table_number: booking.table_number,
      seat_number: booking.seat_number || null,
      event_title: event?.title,
      slot_label: slot?.slot_label || null,
      order_code: booking.order_code,
      checked_in_at: booking.checked_in_at,
    };
  }

  if (booking.payment_status === "rejected" || booking.rsvp_status === "declined") {
    return {
      status: "rejected",
      message: "Անցագիրը մերժված կամ չեղարկված է",
      guest_name: booking.guest_name,
      event_title: event?.title,
      order_code: booking.order_code,
    };
  }

  if (booking.pass_status !== "active" || booking.payment_status === "pending") {
    return {
      status: "pending",
      message: "Վճարումը դեռ հաստատված չէ",
      guest_name: booking.guest_name,
      event_title: event?.title,
      order_code: booking.order_code,
    };
  }

  const nowIso = new Date().toISOString();
  store.bookings_passes[idx] = {
    ...booking,
    pass_status: "used",
    checked_in_at: nowIso,
  };
  writeLocalStore(store);

  return {
    status: "valid",
    message: buildCheckInWelcomeMessage(
      booking.guest_name,
      booking.table_number,
      booking.seat_number
    ),
    guest_name: booking.guest_name,
    guests_count: booking.guests_count,
    table_number: booking.table_number,
    seat_number: booking.seat_number || null,
    event_title: event?.title,
    slot_label: slot?.slot_label || null,
    order_code: booking.order_code,
    checked_in_at: nowIso,
  };
}

// ============================================================================
// ԿԱԶՄԱԿԵՐՊՉԻ ԱՆՁՆԱԿԱՆ ԿԱԲԻՆԵՏ (Organizer Profile, Isolation & Manage Token)
// ============================================================================

function toPublicOrganizer(org: Organizer): PublicOrganizer {
  return {
    id: org.id,
    name: org.name,
    contact: org.contact,
    branch_track: org.branch_track || "personal_celebrations",
    default_payment_details: org.default_payment_details || "",
    telegram_target: org.telegram_target || "",
    created_at: org.created_at,
  };
}

export async function registerOrganizer(input: {
  name: string;
  contact: string;
  branch_track: OrganizerTrack;
  password: string;
}): Promise<PublicOrganizer> {
  const cleanName = input.name.trim();
  const contactCheck = validateOrganizerContactInput(input.contact);
  if (!contactCheck.valid) {
    throw new Error(contactCheck.error || "Անվավեր հեռախոսահամար կամ էլ․ փոստ։");
  }
  const normalizedContact = normalizeOrganizerContact(contactCheck.formatted);
  const validTrack =
    input.branch_track === "personal_celebrations" ||
    input.branch_track === "events_slots";

  if (!validTrack) {
    throw new Error("Խնդրում ենք ընտրել Ձեր գործունեության ուղղությունը։");
  }

  if (!cleanName || !normalizedContact) {
    throw new Error("Խնդրում ենք լրացնել Ձեր անունը և հեռախոսահամարը/էլ․ փոստը։");
  }

  if (!/^\d{4}$/.test(input.password)) {
    throw new Error(
      "PIN կոդը պետք է բաղկացած լինի ճիշտ 4 թվանշանից (օր․՝ 2580)։"
    );
  }

  const passwordHash = hashOrganizerPassword(input.password);

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const existRes = await pool.query(
      "select id from public.organizers where contact = $1 limit 1",
      [normalizedContact]
    );
    if (existRes.rows.length > 0) {
      throw new Error(
        "Այս հեռախոսահամարով կամ էլ․ փոստով կազմակերպիչ արդեն գրանցված է։ Փորձեք մուտք գործել։"
      );
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const insRes = await pool.query(
      `insert into public.organizers (id, name, contact, branch_track, password_hash, created_at)
       values ($1, $2, $3, $4, $5, $6)
       returning *`,
      [id, cleanName, normalizedContact, input.branch_track, passwordHash, createdAt]
    );
    return toPublicOrganizer(mapPgOrganizer(insRes.rows[0]));
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: existing } = await sb
      .from("organizers")
      .select("id")
      .eq("contact", normalizedContact)
      .maybeSingle();

    if (existing) {
      throw new Error(
        "Այս հեռախոսահամարով կամ էլ․ փոստով կազմակերպիչ արդեն գրանցված է։ Փորձեք մուտք գործել։"
      );
    }

    const { data: created, error } = await sb
      .from("organizers")
      .insert({
        name: cleanName,
        contact: normalizedContact,
        branch_track: input.branch_track,
        password_hash: passwordHash,
      })
      .select("*")
      .single();

    if (error || !created) {
      throw new Error(error?.message || "Չհաջողվեց ստեղծել հաշիվը։");
    }

    return toPublicOrganizer(created as Organizer);
  }

  const store = readLocalStore();
  if (store.organizers.some((o) => o.contact === normalizedContact)) {
    throw new Error(
      "Այս հեռախոսահամարով կամ էլ․ փոստով կազմակերպիչ արդեն գրանցված է։ Փորձեք մուտք գործել։"
    );
  }

  const created: Organizer = {
    id: crypto.randomUUID(),
    name: cleanName,
    contact: normalizedContact,
    branch_track: input.branch_track,
    default_payment_details: "",
    telegram_target: "",
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
  };

  store.organizers.push(created);
  writeLocalStore(store);
  return toPublicOrganizer(created);
}

export async function authenticateOrganizer(input: {
  contact: string;
  password: string;
}): Promise<PublicOrganizer | null> {
  const normalizedContact = normalizeOrganizerContact(input.contact);
  if (!normalizedContact || !input.password) return null;

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const res = await pool.query(
      "select * from public.organizers where contact = $1 limit 1",
      [normalizedContact]
    );
    if (res.rows.length === 0) return null;
    const org = mapPgOrganizer(res.rows[0]);
    if (!verifyOrganizerPassword(input.password, org.password_hash)) return null;
    return toPublicOrganizer(org);
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: org } = await sb
      .from("organizers")
      .select("*")
      .eq("contact", normalizedContact)
      .maybeSingle();

    if (!org) return null;
    if (!verifyOrganizerPassword(input.password, org.password_hash)) {
      return null;
    }
    return toPublicOrganizer(org as Organizer);
  }

  const store = readLocalStore();
  const org = store.organizers.find((o) => o.contact === normalizedContact);
  if (!org) return null;
  if (!verifyOrganizerPassword(input.password, org.password_hash)) return null;
  return toPublicOrganizer(org);
}

export async function getOrganizerById(
  organizerId: string
): Promise<PublicOrganizer | null> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const res = await pool.query(
      "select * from public.organizers where id = $1 limit 1",
      [organizerId]
    );
    return res.rows[0] ? toPublicOrganizer(mapPgOrganizer(res.rows[0])) : null;
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: org } = await sb
      .from("organizers")
      .select("*")
      .eq("id", organizerId)
      .maybeSingle();
    return org ? toPublicOrganizer(org as Organizer) : null;
  }

  const store = readLocalStore();
  const org = store.organizers.find((o) => o.id === organizerId);
  return org ? toPublicOrganizer(org) : null;
}

export async function listOrganizerEvents(
  organizerId: string
): Promise<EventWithAvailability[]> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const evRes = await pool.query(
      "select * from public.events where organizer_id = $1 order by created_at desc",
      [organizerId]
    );
    const events = evRes.rows.map(mapPgEvent);
    if (events.length === 0) return [];
    const eventIds = events.map((e) => e.id);

    const [slotsRes, bookingsRes] = await Promise.all([
      pool.query("select * from public.slots where event_id = any($1::text[])", [
        eventIds,
      ]),
      pool.query(
        "select * from public.bookings_passes where event_id = any($1::text[])",
        [eventIds]
      ),
    ]);
    const slots = slotsRes.rows.map(mapPgSlot);
    const bookings = bookingsRes.rows.map(mapPgBooking);

    return events.map((event) =>
      computeEventAvailability(
        event,
        slots.filter((s) => s.event_id === event.id),
        bookings.filter((b) => b.event_id === event.id)
      )
    );
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: events } = await sb
      .from("events")
      .select("*")
      .eq("organizer_id", organizerId)
      .order("created_at", { ascending: false });

    if (!events || events.length === 0) return [];
    const eventIds = events.map((e) => e.id);

    const [{ data: slots }, { data: bookings }] = await Promise.all([
      sb.from("slots").select("*").in("event_id", eventIds),
      sb.from("bookings_passes").select("*").in("event_id", eventIds),
    ]);

    return (events as PortalEvent[]).map((event) =>
      computeEventAvailability(
        event,
        ((slots || []) as EventSlot[]).filter((s) => s.event_id === event.id),
        ((bookings || []) as BookingPass[]).filter(
          (b) => b.event_id === event.id
        )
      )
    );
  }

  const store = readLocalStore();
  return store.events
    .filter((e) => e.organizer_id === organizerId)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .map((event) =>
      computeEventAvailability(
        event,
        store.slots.filter((s) => s.event_id === event.id),
        store.bookings_passes.filter((b) => b.event_id === event.id)
      )
    );
}

export async function listOrganizerBookings(
  organizerId: string,
  eventId?: string
): Promise<AdminBookingView[]> {
  const orgEvents = await listOrganizerEvents(organizerId);
  const allowedIds = new Set(orgEvents.map((e) => e.id));
  if (allowedIds.size === 0) return [];
  if (eventId && !allowedIds.has(eventId)) return [];

  const all = await listAdminBookings(eventId);
  return all.filter((b) => allowedIds.has(b.event_id));
}

export async function getEventWorkspaceByManageToken(token: string): Promise<{
  event: EventWithAvailability;
  bookings: AdminBookingView[];
} | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const evRes = await pool.query(
      "select * from public.events where manage_token = $1 limit 1",
      [cleanToken]
    );
    if (evRes.rows.length === 0) return null;
    const ev = mapPgEvent(evRes.rows[0]);

    const [slotsRes, bookingsRes] = await Promise.all([
      pool.query("select * from public.slots where event_id = $1", [ev.id]),
      pool.query(
        "select * from public.bookings_passes where event_id = $1 order by created_at desc",
        [ev.id]
      ),
    ]);

    const typedSlots = slotsRes.rows.map(mapPgSlot);
    const typedBookings = bookingsRes.rows.map(mapPgBooking);
    const slotMap = new Map(typedSlots.map((s) => [s.id, s]));

    const eventWithAvail = computeEventAvailability(
      ev,
      typedSlots,
      typedBookings
    );
    const viewBookings: AdminBookingView[] = typedBookings.map((b) => ({
      ...b,
      event_title: ev.title,
      event_mode: ev.mode,
      event_slug: ev.slug,
      slot_label: b.slot_id ? slotMap.get(b.slot_id)?.slot_label || null : null,
      total_amount_amd:
        ev.price_amd > 0
          ? ev.price_amd * b.guests_count + (ev.service_fee_amd || 0)
          : 0,
    }));

    return { event: eventWithAvail, bookings: viewBookings };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: ev } = await sb
      .from("events")
      .select("*")
      .eq("manage_token", cleanToken)
      .maybeSingle();

    if (!ev) return null;

    const [{ data: slots }, { data: bookings }] = await Promise.all([
      sb.from("slots").select("*").eq("event_id", ev.id),
      sb
        .from("bookings_passes")
        .select("*")
        .eq("event_id", ev.id)
        .order("created_at", { ascending: false }),
    ]);

    const typedSlots = (slots || []) as EventSlot[];
    const typedBookings = (bookings || []) as BookingPass[];
    const slotMap = new Map(typedSlots.map((s) => [s.id, s]));

    const eventWithAvail = computeEventAvailability(
      ev as PortalEvent,
      typedSlots,
      typedBookings
    );

    const viewBookings: AdminBookingView[] = typedBookings.map((b) => ({
      ...b,
      event_title: ev.title,
      event_mode: ev.mode,
      event_slug: ev.slug,
      slot_label: b.slot_id ? slotMap.get(b.slot_id)?.slot_label || null : null,
      total_amount_amd:
        ev.price_amd > 0
          ? ev.price_amd * b.guests_count + (ev.service_fee_amd || 0)
          : 0,
    }));

    return { event: eventWithAvail, bookings: viewBookings };
  }

  const store = readLocalStore();
  const ev = store.events.find((e) => e.manage_token === cleanToken);
  if (!ev) return null;

  const evSlots = store.slots.filter((s) => s.event_id === ev.id);
  const evBookings = store.bookings_passes
    .filter((b) => b.event_id === ev.id)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  const slotMap = new Map(evSlots.map((s) => [s.id, s]));

  const eventWithAvail = computeEventAvailability(ev, evSlots, evBookings);
  const viewBookings: AdminBookingView[] = evBookings.map((b) => ({
    ...b,
    event_title: ev.title,
    event_mode: ev.mode,
    event_slug: ev.slug,
    slot_label: b.slot_id ? slotMap.get(b.slot_id)?.slot_label || null : null,
    total_amount_amd:
      ev.price_amd > 0
        ? ev.price_amd * b.guests_count + (ev.service_fee_amd || 0)
        : 0,
  }));

  return { event: eventWithAvail, bookings: viewBookings };
}

export async function updateEventSettings(
  eventId: string,
  updates: {
    tables_count?: number;
    table_names?: string[];
    remove_table_name?: string;
    table_capacity?: number;
    allow_multi_guest?: boolean;
    theme_preset?: EventThemePreset;
    payment_details?: string;
    organizer_telegram?: string;
    is_public?: boolean;
    cover_image_url?: string;
  }
): Promise<boolean> {
  const cleanUpdates: Partial<PortalEvent> = {};
  if (updates.tables_count !== undefined) {
    cleanUpdates.tables_count = Math.max(
      0,
      Math.min(200, Math.floor(updates.tables_count))
    );
  }
  if (updates.table_names !== undefined) {
    cleanUpdates.table_names = updates.table_names
      .map((n) => String(n).trim())
      .filter(Boolean);
    cleanUpdates.tables_count = cleanUpdates.table_names.length;
  }
  if (updates.table_capacity !== undefined) {
    cleanUpdates.table_capacity = Math.max(
      1,
      Math.min(50, Math.floor(updates.table_capacity))
    );
  }
  if (updates.allow_multi_guest !== undefined) {
    cleanUpdates.allow_multi_guest = Boolean(updates.allow_multi_guest);
  }
  if (updates.theme_preset !== undefined) {
    cleanUpdates.theme_preset = sanitizeThemePreset(updates.theme_preset);
  }
  if (updates.payment_details !== undefined) {
    cleanUpdates.payment_details = updates.payment_details.trim();
  }
  if (updates.organizer_telegram !== undefined) {
    cleanUpdates.organizer_telegram = updates.organizer_telegram.trim();
  }
  if (updates.is_public !== undefined) {
    cleanUpdates.is_public = Boolean(updates.is_public);
  }
  if (updates.cover_image_url !== undefined) {
    cleanUpdates.cover_image_url = updates.cover_image_url.trim().slice(0, 600);
  }

  const removeTableName = updates.remove_table_name?.trim() || "";

  if (Object.keys(cleanUpdates).length === 0 && !removeTableName) return true;

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    if (removeTableName) {
      await pool.query(
        `update public.bookings_passes
         set table_number = null, seat_number = null
         where event_id = $1 and trim(coalesce(table_number, '')) = $2`,
        [eventId, removeTableName]
      );
    }

    const sets: string[] = [];
    const values: unknown[] = [];
    let i = 1;
    if (cleanUpdates.tables_count !== undefined) {
      sets.push(`tables_count = $${i++}`);
      values.push(cleanUpdates.tables_count);
    }
    if (cleanUpdates.table_names !== undefined) {
      sets.push(`table_names = $${i++}::jsonb`);
      values.push(JSON.stringify(cleanUpdates.table_names));
    }
    if (cleanUpdates.table_capacity !== undefined) {
      sets.push(`table_capacity = $${i++}`);
      values.push(cleanUpdates.table_capacity);
    }
    if (cleanUpdates.allow_multi_guest !== undefined) {
      sets.push(`allow_multi_guest = $${i++}`);
      values.push(cleanUpdates.allow_multi_guest);
    }
    if (cleanUpdates.theme_preset !== undefined) {
      sets.push(`theme_preset = $${i++}`);
      values.push(cleanUpdates.theme_preset);
    }
    if (cleanUpdates.payment_details !== undefined) {
      sets.push(`payment_details = $${i++}`);
      values.push(cleanUpdates.payment_details);
    }
    if (cleanUpdates.organizer_telegram !== undefined) {
      sets.push(`organizer_telegram = $${i++}`);
      values.push(cleanUpdates.organizer_telegram);
    }
    if (cleanUpdates.is_public !== undefined) {
      sets.push(`is_public = case when mode = 'invitation' then false else $${i++} end`);
      values.push(cleanUpdates.is_public);
    }
    if (cleanUpdates.cover_image_url !== undefined) {
      sets.push(`cover_image_url = $${i++}`);
      values.push(cleanUpdates.cover_image_url);
    }
    if (sets.length === 0) return true;
    values.push(eventId);
    const res = await pool.query(
      `update public.events set ${sets.join(", ")} where id = $${i}`,
      values
    );
    return (res.rowCount ?? 0) > 0;
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    if (removeTableName) {
      await sb
        .from("bookings_passes")
        .update({ table_number: null, seat_number: null })
        .eq("event_id", eventId)
        .eq("table_number", removeTableName);
    }
    if (Object.keys(cleanUpdates).length === 0) return true;
    const { error } = await sb
      .from("events")
      .update(cleanUpdates)
      .eq("id", eventId);
    return !error;
  }

  const store = readLocalStore();
  const idx = store.events.findIndex((e) => e.id === eventId);
  if (idx === -1) return false;
  if (removeTableName) {
    store.bookings_passes = store.bookings_passes.map((b) =>
      b.event_id === eventId && (b.table_number || "").trim() === removeTableName
        ? { ...b, table_number: null, seat_number: null }
        : b
    );
  }
  store.events[idx] = { ...store.events[idx], ...cleanUpdates };
  writeLocalStore(store);
  return true;
}

export async function updateEventTableCapacity(
  eventId: string,
  tableCapacity: number
): Promise<boolean> {
  return updateEventSettings(eventId, { table_capacity: tableCapacity });
}

export async function updateOrganizerProfile(
  organizerId: string,
  updates: {
    name?: string;
    contact?: string;
    new_pin?: string;
    default_payment_details?: string;
    telegram_target?: string;
  }
): Promise<PublicOrganizer | null> {
  const cleanUpdates: Partial<Organizer> = {};

  if (updates.name !== undefined) {
    const trimmedName = updates.name.trim();
    if (trimmedName.length < 2) {
      throw new Error("Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։");
    }
    cleanUpdates.name = trimmedName;
  }

  if (updates.contact !== undefined) {
    const trimmedContact = updates.contact.trim();
    const check = validateOrganizerContactInput(trimmedContact);
    if (!check.valid) {
      throw new Error(
        check.error || "Խնդրում ենք նշել ճիշտ հեռախոսահամար կամ էլ․ փոստ։"
      );
    }
    cleanUpdates.contact = normalizeOrganizerContact(check.formatted);
  }

  if (updates.new_pin !== undefined && updates.new_pin.trim() !== "") {
    const trimmedPin = updates.new_pin.trim();
    if (!/^\d{4}$/.test(trimmedPin)) {
      throw new Error("Նոր PIN կոդը պետք է կազմված լինի ճիշտ 4 թվանշանից։");
    }
    cleanUpdates.password_hash = hashOrganizerPassword(trimmedPin);
  }

  if (updates.default_payment_details !== undefined) {
    cleanUpdates.default_payment_details =
      updates.default_payment_details.trim();
  }
  if (updates.telegram_target !== undefined) {
    cleanUpdates.telegram_target = updates.telegram_target.trim();
  }

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const existingRes = await pool.query(
      "select * from public.organizers where id = $1 limit 1",
      [organizerId]
    );
    if (existingRes.rows.length === 0) return null;
    const existing = mapPgOrganizer(existingRes.rows[0]);
    const oldNormContact = normalizeOrganizerContact(existing.contact);

    if (
      cleanUpdates.contact &&
      cleanUpdates.contact !== existing.contact
    ) {
      const dupRes = await pool.query(
        "select id from public.organizers where contact = $1 and id <> $2 limit 1",
        [cleanUpdates.contact, organizerId]
      );
      if (dupRes.rows.length > 0) {
        throw new Error(
          "Այս հեռախոսահամարով կամ էլ․ փոստով արդեն կա գրանցված կազմակերպիչ։"
        );
      }
    }

    const sets: string[] = [];
    const values: unknown[] = [];
    let i = 1;
    if (cleanUpdates.name !== undefined) {
      sets.push(`name = $${i++}`);
      values.push(cleanUpdates.name);
    }
    if (cleanUpdates.contact !== undefined) {
      sets.push(`contact = $${i++}`);
      values.push(cleanUpdates.contact);
    }
    if (cleanUpdates.password_hash !== undefined) {
      sets.push(`password_hash = $${i++}`);
      values.push(cleanUpdates.password_hash);
    }
    if (cleanUpdates.default_payment_details !== undefined) {
      sets.push(`default_payment_details = $${i++}`);
      values.push(cleanUpdates.default_payment_details);
    }
    if (cleanUpdates.telegram_target !== undefined) {
      sets.push(`telegram_target = $${i++}`);
      values.push(cleanUpdates.telegram_target);
    }
    if (sets.length === 0) {
      return toPublicOrganizer(existing);
    }
    values.push(organizerId);
    const res = await pool.query(
      `update public.organizers set ${sets.join(", ")} where id = $${i} returning *`,
      values
    );
    const updated = res.rows[0] ? mapPgOrganizer(res.rows[0]) : null;
    if (!updated) return null;

    // Եթե փոխվել է անունը կամ կոնտակտը, թարմացնում ենք նաև իր հյուրի գրանցումները
    if (
      oldNormContact &&
      (cleanUpdates.name !== undefined || cleanUpdates.contact !== undefined)
    ) {
      const bkRes = await pool.query("select id, guest_contact from public.bookings_passes");
      const matchingIds = bkRes.rows
        .filter(
          (row: { id: string; guest_contact?: string }) =>
            row.guest_contact &&
            normalizeOrganizerContact(String(row.guest_contact)) === oldNormContact
        )
        .map((row: { id: string }) => row.id);

      if (matchingIds.length > 0) {
        await pool.query(
          `update public.bookings_passes
           set guest_name = coalesce($1, guest_name),
               guest_contact = coalesce($2, guest_contact)
           where id = any($3::text[])`,
          [
            cleanUpdates.name ?? null,
            cleanUpdates.contact ?? null,
            matchingIds,
          ]
        );
      }
    }

    return toPublicOrganizer(updated);
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: existing } = await sb
      .from("organizers")
      .select("*")
      .eq("id", organizerId)
      .maybeSingle();
    if (!existing) return null;
    const oldNormContact = normalizeOrganizerContact(
      (existing as Organizer).contact
    );

    if (
      cleanUpdates.contact &&
      cleanUpdates.contact !== (existing as Organizer).contact
    ) {
      const { data: dup } = await sb
        .from("organizers")
        .select("id")
        .eq("contact", cleanUpdates.contact)
        .neq("id", organizerId)
        .maybeSingle();
      if (dup) {
        throw new Error(
          "Այս հեռախոսահամարով կամ էլ․ փոստով արդեն կա գրանցված կազմակերպիչ։"
        );
      }
    }

    const { data, error } = await sb
      .from("organizers")
      .update(cleanUpdates)
      .eq("id", organizerId)
      .select("*")
      .maybeSingle();
    if (error || !data) return null;

    if (
      oldNormContact &&
      (cleanUpdates.name !== undefined || cleanUpdates.contact !== undefined)
    ) {
      const { data: allBookings } = await sb
        .from("bookings_passes")
        .select("id, guest_contact");
      const matchingIds = ((allBookings || []) as { id: string; guest_contact?: string }[])
        .filter(
          (row) =>
            row.guest_contact &&
            normalizeOrganizerContact(row.guest_contact) === oldNormContact
        )
        .map((row) => row.id);

      if (matchingIds.length > 0) {
        const bkUpdates: Partial<BookingPass> = {};
        if (cleanUpdates.name !== undefined) bkUpdates.guest_name = cleanUpdates.name;
        if (cleanUpdates.contact !== undefined) {
          bkUpdates.guest_contact = cleanUpdates.contact;
        }
        await sb
          .from("bookings_passes")
          .update(bkUpdates)
          .in("id", matchingIds);
      }
    }

    return toPublicOrganizer(data as Organizer);
  }

  const store = readLocalStore();
  const idx = store.organizers.findIndex((o) => o.id === organizerId);
  if (idx === -1) return null;

  const oldNormContact = normalizeOrganizerContact(store.organizers[idx].contact);
  if (
    cleanUpdates.contact &&
    cleanUpdates.contact !== store.organizers[idx].contact
  ) {
    const dup = store.organizers.find(
      (o) => o.id !== organizerId && o.contact === cleanUpdates.contact
    );
    if (dup) {
      throw new Error(
        "Այս հեռախոսահամարով կամ էլ․ փոստով արդեն կա գրանցված կազմակերպիչ։"
      );
    }
  }

  store.organizers[idx] = { ...store.organizers[idx], ...cleanUpdates };

  if (
    oldNormContact &&
    (cleanUpdates.name !== undefined || cleanUpdates.contact !== undefined)
  ) {
    store.bookings_passes = store.bookings_passes.map((b) =>
      b.guest_contact &&
      normalizeOrganizerContact(b.guest_contact) === oldNormContact
        ? {
            ...b,
            ...(cleanUpdates.name !== undefined
              ? { guest_name: cleanUpdates.name }
              : {}),
            ...(cleanUpdates.contact !== undefined
              ? { guest_contact: cleanUpdates.contact }
              : {}),
          }
        : b
    );
  }

  writeLocalStore(store);
  return toPublicOrganizer(store.organizers[idx]);
}

export async function resolveOrganizerTelegramTarget(
  event: PortalEvent
): Promise<string> {
  if (event.organizer_telegram?.trim()) {
    return event.organizer_telegram.trim();
  }
  if (event.organizer_id) {
    const org = await getOrganizerById(event.organizer_id);
    if (org?.telegram_target?.trim()) {
      return org.telegram_target.trim();
    }
  }
  return "";
}

export async function getEventOrganizerId(
  eventId: string
): Promise<string | null> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const res = await pool.query<{ organizer_id: string | null }>(
      "select organizer_id from public.events where id = $1 limit 1",
      [eventId]
    );
    return res.rows[0]?.organizer_id || null;
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data } = await sb
      .from("events")
      .select("organizer_id")
      .eq("id", eventId)
      .maybeSingle();
    return data?.organizer_id || null;
  }

  const store = readLocalStore();
  return store.events.find((e) => e.id === eventId)?.organizer_id || null;
}

export async function getBookingEventId(
  bookingId: string
): Promise<string | null> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const res = await pool.query<{ event_id: string }>(
      "select event_id from public.bookings_passes where id = $1 limit 1",
      [bookingId]
    );
    return res.rows[0]?.event_id || null;
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data } = await sb
      .from("bookings_passes")
      .select("event_id")
      .eq("id", bookingId)
      .maybeSingle();
    return data?.event_id || null;
  }

  const store = readLocalStore();
  return store.bookings_passes.find((b) => b.id === bookingId)?.event_id || null;
}

export async function updateGuestPassDetails(
  passCode: string,
  input: {
    guest_name?: string;
    guest_contact?: string;
    wish_text?: string;
  }
): Promise<PublicPassView | null> {
  const normalized = passCode.trim().toUpperCase();
  if (!normalized) return null;

  const nextName =
    input.guest_name !== undefined ? input.guest_name.trim() : undefined;
  if (nextName !== undefined && nextName.length < 2) {
    throw new Error("Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։");
  }

  let nextContact: string | undefined = undefined;
  if (input.guest_contact !== undefined) {
    const trimmed = input.guest_contact.trim();
    if (trimmed) {
      const check = validateGuestContact(trimmed, { required: false });
      if (!check.valid) {
        throw new Error(
          check.error || "Խնդրում ենք նշել ճիշտ հեռախոսահամար կամ կապի տվյալ։"
        );
      }
      nextContact = check.formatted;
    } else {
      nextContact = "";
    }
  }

  const nextWish =
    input.wish_text !== undefined ? input.wish_text.trim().slice(0, 600) : undefined;

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const existRes = await pool.query(
      "select * from public.bookings_passes where upper(pass_code) = $1 limit 1",
      [normalized]
    );
    if (existRes.rows.length === 0) return null;
    const existing = mapPgBooking(existRes.rows[0]);

    const finalName = nextName ?? existing.guest_name;
    const finalContact =
      nextContact !== undefined ? nextContact : existing.guest_contact;
    const finalWish = nextWish !== undefined ? nextWish : existing.wish_text;

    await pool.query(
      `update public.bookings_passes
       set guest_name = $1, guest_contact = $2, wish_text = $3
       where id = $4`,
      [finalName, finalContact, finalWish, existing.id]
    );

    return getPublicPassByCode(normalized, { includeSeating: true });
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: existing } = await sb
      .from("bookings_passes")
      .select("*")
      .eq("pass_code", normalized)
      .maybeSingle();
    if (!existing) return null;

    const updates: Partial<BookingPass> = {};
    if (nextName !== undefined) updates.guest_name = nextName;
    if (nextContact !== undefined) updates.guest_contact = nextContact;
    if (nextWish !== undefined) updates.wish_text = nextWish;

    if (Object.keys(updates).length > 0) {
      await sb.from("bookings_passes").update(updates).eq("id", existing.id);
    }

    return getPublicPassByCode(normalized, { includeSeating: true });
  }

  const store = readLocalStore();
  const idx = store.bookings_passes.findIndex(
    (b) => b.pass_code.toUpperCase() === normalized
  );
  if (idx === -1) return null;

  store.bookings_passes[idx] = {
    ...store.bookings_passes[idx],
    ...(nextName !== undefined ? { guest_name: nextName } : {}),
    ...(nextContact !== undefined ? { guest_contact: nextContact } : {}),
    ...(nextWish !== undefined ? { wish_text: nextWish } : {}),
  };
  writeLocalStore(store);

  return getPublicPassByCode(normalized, { includeSeating: true });
}

function splitPhoneAndEmail(contact: string): { phone: string; email: string } {
  const clean = (contact || "").trim();
  if (!clean) return { phone: "", email: "" };
  if (clean.includes("@") && !clean.startsWith("@")) {
    return { phone: "", email: clean };
  }
  if (clean.startsWith("@")) {
    return { phone: "", email: "" };
  }
  return { phone: clean, email: "" };
}

function buildAdminUserRecords(
  organizers: Organizer[],
  events: PortalEvent[],
  bookings: BookingPass[]
): AdminUserRecord[] {
  const eventById = new Map(events.map((e) => [e.id, e]));
  const eventsByOrgId = new Map<string, PortalEvent[]>();
  for (const ev of events) {
    if (ev.organizer_id) {
      const list = eventsByOrgId.get(ev.organizer_id) || [];
      list.push(ev);
      eventsByOrgId.set(ev.organizer_id, list);
    }
  }

  const organizerByNormalizedContact = new Map<string, AdminUserRecord>();
  const records: AdminUserRecord[] = [];

  for (const org of organizers) {
    const { phone, email } = splitPhoneAndEmail(org.contact);
    const orgEvents = (eventsByOrgId.get(org.id) || [])
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .map((ev) => ({
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        manage_token: ev.manage_token,
        manage_pin: ev.manage_pin || "",
        mode: ev.mode,
        created_at: ev.created_at,
      }));

    const rec: AdminUserRecord = {
      id: `org:${org.id}`,
      role: "organizer",
      name: org.name,
      contact: org.contact,
      phone,
      email,
      branch_track: org.branch_track,
      telegram_target: org.telegram_target || "",
      created_at: org.created_at,
      events: orgEvents,
      participations: [],
    };
    records.push(rec);
    const norm = normalizeOrganizerContact(org.contact);
    if (norm) {
      organizerByNormalizedContact.set(norm, rec);
    }
  }

  // Բոլոր գրանցված հյուրերը/մասնակիցները՝ խմբավորված ըստ կոնտակտի կամ անուն+միջոցառման
  const guestMap = new Map<string, AdminUserRecord>();

  for (const bk of bookings) {
    const ev = eventById.get(bk.event_id);
    const participation = {
      booking_id: bk.id,
      event_title: ev?.title || "Անհայտ միջոցառում",
      event_slug: ev?.slug || "",
      order_code: bk.order_code,
      pass_code: bk.pass_code,
      rsvp_status: bk.rsvp_status,
      payment_status: bk.payment_status,
      pass_status: bk.pass_status,
      table_number: bk.table_number ?? null,
      seat_number: bk.seat_number ?? null,
      created_at: bk.created_at,
    };

    const normContact = bk.guest_contact?.trim()
      ? normalizeOrganizerContact(bk.guest_contact)
      : "";

    // Եթե այս կոնտակտով արդեն կա գրանցված կազմակերպիչ, կցում ենք նաև իր մասնակցություններին
    if (normContact && organizerByNormalizedContact.has(normContact)) {
      organizerByNormalizedContact.get(normContact)!.participations.push(participation);
      continue;
    }

    const guestKey = normContact
      ? `c:${normContact}`
      : `n:${bk.guest_name.trim().toLowerCase()}:${bk.group_code || bk.id}`;

    const existing = guestMap.get(guestKey);
    if (existing) {
      existing.participations.push(participation);
      if (
        new Date(bk.created_at).getTime() <
        new Date(existing.created_at).getTime()
      ) {
        existing.created_at = bk.created_at;
      }
    } else {
      const { phone, email } = splitPhoneAndEmail(bk.guest_contact || "");
      const rec: AdminUserRecord = {
        id: `guest:${bk.id}`,
        role: "guest",
        name: bk.guest_name,
        contact: bk.guest_contact || "",
        phone,
        email,
        telegram_target: bk.guest_contact?.trim().startsWith("@")
          ? bk.guest_contact.trim()
          : "",
        created_at: bk.created_at,
        events: [],
        participations: [participation],
      };
      guestMap.set(guestKey, rec);
    }
  }

  const allRecords = [...records, ...Array.from(guestMap.values())];
  allRecords.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return allRecords;
}

export async function listAdminUsers(): Promise<AdminUserRecord[]> {
  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const [orgRes, evRes, bkRes] = await Promise.all([
      pool.query("select * from public.organizers order by created_at desc"),
      pool.query("select * from public.events order by created_at desc"),
      pool.query("select * from public.bookings_passes order by created_at desc"),
    ]);
    return buildAdminUserRecords(
      orgRes.rows.map(mapPgOrganizer),
      evRes.rows.map(mapPgEvent),
      bkRes.rows.map(mapPgBooking)
    );
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const [{ data: orgs }, { data: events }, { data: bookings }] =
      await Promise.all([
        sb.from("organizers").select("*").order("created_at", { ascending: false }),
        sb.from("events").select("*").order("created_at", { ascending: false }),
        sb
          .from("bookings_passes")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);
    return buildAdminUserRecords(
      (orgs || []) as Organizer[],
      (events || []) as PortalEvent[],
      (bookings || []) as BookingPass[]
    );
  }

  const store = readLocalStore();
  return buildAdminUserRecords(
    store.organizers,
    store.events,
    store.bookings_passes
  );
}

function buildParticipationFromBooking(
  bk: BookingPass,
  ev: PortalEvent | undefined
): UserProfileParticipation {
  return {
    booking_id: bk.id,
    event_id: bk.event_id,
    event_title: ev?.title || "Անհայտ միջոցառում",
    event_slug: ev?.slug || "",
    event_date: ev?.event_date || bk.created_at,
    event_location: ev?.location_name || "",
    event_mode: ev?.mode || "invitation",
    order_code: bk.order_code,
    pass_code: bk.pass_code,
    guest_name: bk.guest_name,
    guest_contact: bk.guest_contact || "",
    wish_text: bk.wish_text || "",
    rsvp_status: bk.rsvp_status,
    payment_status: bk.payment_status,
    pass_status: bk.pass_status,
    table_number: bk.table_number ?? null,
    seat_number: bk.seat_number ?? null,
    created_at: bk.created_at,
  };
}

export async function getUserProfileSnapshot(input: {
  organizerId?: string | null;
  passCodes?: string[];
  lookupContact?: string;
  lookupName?: string;
  lookupOrderCode?: string;
}): Promise<UserProfileSnapshot> {
  const organizer = input.organizerId
    ? await getOrganizerById(input.organizerId)
    : null;

  const cleanPassCodes = Array.from(
    new Set(
      (input.passCodes || [])
        .map((c) => String(c || "").trim().toUpperCase())
        .filter((c) => c.length >= 6)
    )
  ).slice(0, 60);

  const cleanOrderCode = (input.lookupOrderCode || "").trim().toUpperCase();
  const cleanLookupContact = (input.lookupContact || "").trim();
  const cleanLookupName = (input.lookupName || "").trim().toLowerCase();
  const normLookupContact = cleanLookupContact
    ? normalizeOrganizerContact(cleanLookupContact)
    : "";
  const normOrgContact = organizer?.contact
    ? normalizeOrganizerContact(organizer.contact)
    : "";

  let allEvents: PortalEvent[] = [];
  let allBookings: BookingPass[] = [];

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    const [evRes, bkRes] = await Promise.all([
      pool.query("select * from public.events order by created_at desc"),
      pool.query(
        "select * from public.bookings_passes order by created_at desc"
      ),
    ]);
    allEvents = evRes.rows.map(mapPgEvent);
    allBookings = bkRes.rows.map(mapPgBooking);
  } else if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const [{ data: evs }, { data: bks }] = await Promise.all([
      sb.from("events").select("*").order("created_at", { ascending: false }),
      sb
        .from("bookings_passes")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);
    allEvents = (evs || []) as PortalEvent[];
    allBookings = (bks || []) as BookingPass[];
  } else {
    const store = readLocalStore();
    allEvents = [...store.events].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    allBookings = [...store.bookings_passes].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  const eventById = new Map(allEvents.map((e) => [e.id, e]));

  const createdEvents = organizer
    ? allEvents
        .filter((ev) => ev.organizer_id === organizer.id)
        .map((ev) => ({
          id: ev.id,
          title: ev.title,
          slug: ev.slug,
          manage_token: ev.manage_token,
          manage_pin: ev.manage_pin || "",
          mode: ev.mode,
          created_at: ev.created_at,
        }))
    : [];

  const passCodeSet = new Set(cleanPassCodes);
  const matchedBookings: BookingPass[] = [];
  const seenIds = new Set<string>();

  for (const bk of allBookings) {
    if (seenIds.has(bk.id)) continue;
    const bkNormContact = bk.guest_contact?.trim()
      ? normalizeOrganizerContact(bk.guest_contact)
      : "";
    const bkPassUpper = bk.pass_code.toUpperCase();
    const bkOrderUpper = bk.order_code.toUpperCase();
    const bkGroupUpper = (bk.group_code || "").toUpperCase();

    let matches = false;

    if (passCodeSet.has(bkPassUpper)) {
      matches = true;
    } else if (normOrgContact && bkNormContact === normOrgContact) {
      matches = true;
    } else if (
      cleanOrderCode.length >= 4 &&
      (bkOrderUpper === cleanOrderCode ||
        bkGroupUpper === cleanOrderCode ||
        bkPassUpper === cleanOrderCode)
    ) {
      matches = true;
    } else if (
      normLookupContact.length >= 5 &&
      cleanLookupName.length >= 2 &&
      bkNormContact === normLookupContact &&
      bk.guest_name.toLowerCase().includes(cleanLookupName)
    ) {
      matches = true;
    }

    if (matches) {
      seenIds.add(bk.id);
      matchedBookings.push(bk);
    }
  }

  const participations = matchedBookings.map((bk) =>
    buildParticipationFromBooking(bk, eventById.get(bk.event_id))
  );

  const primaryBooking = matchedBookings[0];
  const resolvedName = organizer?.name || primaryBooking?.guest_name || "";
  const resolvedContact =
    organizer?.contact || primaryBooking?.guest_contact || "";

  return {
    role: organizer ? "organizer" : "guest",
    organizer,
    name: resolvedName,
    contact: resolvedContact,
    created_events: createdEvents,
    participations,
  };
}

export async function updateUserProfileAndPasses(input: {
  organizerId?: string | null;
  passCodes?: string[];
  name?: string;
  contact?: string;
  new_pin?: string;
  telegram_target?: string;
  default_payment_details?: string;
}): Promise<{
  updatedPassesCount: number;
  organizer: PublicOrganizer | null;
  name: string;
  contact: string;
}> {
  const cleanName = input.name !== undefined ? input.name.trim() : undefined;
  if (cleanName !== undefined && cleanName.length < 2) {
    throw new Error("Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։");
  }

  const cleanPassCodes = Array.from(
    new Set(
      (input.passCodes || [])
        .map((c) => String(c || "").trim().toUpperCase())
        .filter((c) => c.length >= 6)
    )
  ).slice(0, 60);

  let updatedOrganizer: PublicOrganizer | null = null;
  let finalGuestContact: string | undefined = undefined;

  if (input.organizerId) {
    updatedOrganizer = await updateOrganizerProfile(input.organizerId, {
      name: cleanName,
      contact: input.contact,
      new_pin: input.new_pin,
      telegram_target: input.telegram_target,
      default_payment_details: input.default_payment_details,
    });
    finalGuestContact = updatedOrganizer?.contact;
  } else if (input.contact !== undefined) {
    const trimmed = input.contact.trim();
    if (trimmed) {
      const check = validateGuestContact(trimmed, { required: false });
      if (!check.valid) {
        throw new Error(
          check.error || "Խնդրում ենք նշել ճիշտ հեռախոսահամար կամ էլ․ փոստ։"
        );
      }
      finalGuestContact = check.formatted;
    } else {
      finalGuestContact = "";
    }
  }

  let updatedPassesCount = 0;

  if (
    cleanPassCodes.length > 0 &&
    (cleanName !== undefined || finalGuestContact !== undefined)
  ) {
    if (isPostgresConfigured()) {
      const pool = await ensurePostgresReady();
      const res = await pool.query(
        `update public.bookings_passes
         set guest_name = coalesce($1, guest_name),
             guest_contact = coalesce($2, guest_contact)
         where upper(pass_code) = any($3::text[])
         returning id`,
        [cleanName ?? null, finalGuestContact ?? null, cleanPassCodes]
      );
      updatedPassesCount = res.rowCount || 0;
    } else if (isSupabaseConfigured()) {
      const sb = getSupabaseServerClient()!;
      const updates: Partial<BookingPass> = {};
      if (cleanName !== undefined) updates.guest_name = cleanName;
      if (finalGuestContact !== undefined) {
        updates.guest_contact = finalGuestContact;
      }
      const { data } = await sb
        .from("bookings_passes")
        .update(updates)
        .in("pass_code", cleanPassCodes)
        .select("id");
      updatedPassesCount = (data || []).length;
    } else {
      const store = readLocalStore();
      const codeSet = new Set(cleanPassCodes);
      store.bookings_passes = store.bookings_passes.map((b) => {
        if (!codeSet.has(b.pass_code.toUpperCase())) return b;
        updatedPassesCount += 1;
        return {
          ...b,
          ...(cleanName !== undefined ? { guest_name: cleanName } : {}),
          ...(finalGuestContact !== undefined
            ? { guest_contact: finalGuestContact }
            : {}),
        };
      });
      writeLocalStore(store);
    }
  }

  return {
    updatedPassesCount,
    organizer: updatedOrganizer,
    name: updatedOrganizer?.name || cleanName || "",
    contact: updatedOrganizer?.contact || finalGuestContact || "",
  };
}

export async function adminUpdateUser(input: {
  userId: string;
  role: "organizer" | "guest";
  bookingIds?: string[];
  name?: string;
  contact?: string;
  telegram_target?: string;
  new_pin?: string;
}): Promise<{ ok: boolean }> {
  const cleanName = input.name !== undefined ? input.name.trim() : undefined;
  if (cleanName !== undefined && cleanName.length < 2) {
    throw new Error("Խնդրում ենք մուտքագրել առնվազն 2 նիշից բաղկացած անուն։");
  }

  const cleanBookingIds = Array.from(
    new Set(
      (input.bookingIds || [])
        .map((id) => String(id || "").trim())
        .filter(Boolean)
    )
  );

  // 1. Կազմակերպչի խմբագրում (թարմացնում է organizers + համընկնող bookings_passes)
  if (input.role === "organizer" && input.userId.startsWith("org:")) {
    const organizerId = input.userId.slice(4);
    const updatedOrg = await updateOrganizerProfile(organizerId, {
      name: cleanName,
      contact: input.contact !== undefined ? input.contact.trim() : undefined,
      telegram_target:
        input.telegram_target !== undefined
          ? input.telegram_target.trim()
          : undefined,
      new_pin:
        input.new_pin !== undefined && input.new_pin.trim() !== ""
          ? input.new_pin.trim()
          : undefined,
    });
    if (!updatedOrg) {
      throw new Error("Օգտատերը չի գտնվել։");
    }

    // Եթե փոխանցվել են նաև կոնկրետ մասնակցությունների bookingId-ներ, սինխրոնացնում ենք նաև դրանք
    if (cleanBookingIds.length > 0) {
      if (isPostgresConfigured()) {
        const pool = await ensurePostgresReady();
        await pool.query(
          `update public.bookings_passes
           set guest_name = $1, guest_contact = $2
           where id = any($3::text[])`,
          [updatedOrg.name, updatedOrg.contact, cleanBookingIds]
        );
      } else if (isSupabaseConfigured()) {
        const sb = getSupabaseServerClient()!;
        await sb
          .from("bookings_passes")
          .update({
            guest_name: updatedOrg.name,
            guest_contact: updatedOrg.contact,
          })
          .in("id", cleanBookingIds);
      } else {
        const store = readLocalStore();
        const idSet = new Set(cleanBookingIds);
        store.bookings_passes = store.bookings_passes.map((b) =>
          idSet.has(b.id)
            ? {
                ...b,
                guest_name: updatedOrg.name,
                guest_contact: updatedOrg.contact,
              }
            : b
        );
        writeLocalStore(store);
      }
    }

    return { ok: true };
  }

  // 2. Հյուրի խմբագրում (թարմացնում է տվյալ հյուրի բոլոր bookings_passes գրառումները)
  const targetIds =
    cleanBookingIds.length > 0
      ? cleanBookingIds
      : input.userId.startsWith("guest:")
      ? [input.userId.slice(6)]
      : [];

  if (targetIds.length === 0) {
    throw new Error("Հյուրի գրառումը չի գտնվել։");
  }

  let finalContact: string | undefined = undefined;
  if (input.contact !== undefined) {
    const trimmed = input.contact.trim();
    if (!trimmed) {
      finalContact = "";
    } else if (trimmed.startsWith("@")) {
      finalContact = trimmed;
    } else {
      const check = validateGuestContact(trimmed, { required: false });
      if (!check.valid) {
        throw new Error(
          check.error || "Խնդրում ենք նշել ճիշտ հեռախոսահամար կամ էլ․ փոստ։"
        );
      }
      finalContact = check.formatted;
    }
  } else if (
    input.telegram_target !== undefined &&
    input.telegram_target.trim().startsWith("@")
  ) {
    finalContact = input.telegram_target.trim();
  }

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    await pool.query(
      `update public.bookings_passes
       set guest_name = coalesce($1, guest_name),
           guest_contact = coalesce($2, guest_contact)
       where id = any($3::text[])`,
      [cleanName ?? null, finalContact ?? null, targetIds]
    );
    return { ok: true };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const updates: Partial<BookingPass> = {};
    if (cleanName !== undefined) updates.guest_name = cleanName;
    if (finalContact !== undefined) updates.guest_contact = finalContact;
    if (Object.keys(updates).length > 0) {
      await sb.from("bookings_passes").update(updates).in("id", targetIds);
    }
    return { ok: true };
  }

  const store = readLocalStore();
  const idSet = new Set(targetIds);
  store.bookings_passes = store.bookings_passes.map((b) =>
    idSet.has(b.id)
      ? {
          ...b,
          ...(cleanName !== undefined ? { guest_name: cleanName } : {}),
          ...(finalContact !== undefined ? { guest_contact: finalContact } : {}),
        }
      : b
  );
  writeLocalStore(store);
  return { ok: true };
}

export async function adminDeleteUser(input: {
  userId: string;
  role: "organizer" | "guest";
  bookingIds?: string[];
  deleteEvents?: boolean;
}): Promise<{ ok: boolean }> {
  const cleanBookingIds = Array.from(
    new Set(
      (input.bookingIds || [])
        .map((id) => String(id || "").trim())
        .filter(Boolean)
    )
  );

  // 1. Կազմակերպչի ջնջում (ըստ ընտրության՝ նաև իր ստեղծած ոչ-դեմո միջոցառումներով)
  if (input.role === "organizer" && input.userId.startsWith("org:")) {
    const organizerId = input.userId.slice(4);
    const shouldDeleteEvents = Boolean(input.deleteEvents);

    if (isPostgresConfigured()) {
      const pool = await ensurePostgresReady();
      if (shouldDeleteEvents) {
        await pool.query(
          "delete from public.events where organizer_id = $1 and is_demo = false",
          [organizerId]
        );
      }
      if (cleanBookingIds.length > 0) {
        await pool.query(
          "delete from public.bookings_passes where id = any($1::text[])",
          [cleanBookingIds]
        );
      }
      await pool.query("delete from public.organizers where id = $1", [
        organizerId,
      ]);
      return { ok: true };
    }

    if (isSupabaseConfigured()) {
      const sb = getSupabaseServerClient()!;
      if (shouldDeleteEvents) {
        await sb
          .from("events")
          .delete()
          .eq("organizer_id", organizerId)
          .eq("is_demo", false);
      }
      if (cleanBookingIds.length > 0) {
        await sb.from("bookings_passes").delete().in("id", cleanBookingIds);
      }
      await sb.from("organizers").delete().eq("id", organizerId);
      return { ok: true };
    }

    const store = readLocalStore();
    if (shouldDeleteEvents) {
      const deletedEventIds = new Set(
        store.events
          .filter((e) => e.organizer_id === organizerId && !e.is_demo)
          .map((e) => e.id)
      );
      store.events = store.events.filter((e) => !deletedEventIds.has(e.id));
      store.slots = store.slots.filter((s) => !deletedEventIds.has(s.event_id));
      store.bookings_passes = store.bookings_passes.filter(
        (b) => !deletedEventIds.has(b.event_id)
      );
    } else {
      store.events = store.events.map((e) =>
        e.organizer_id === organizerId ? { ...e, organizer_id: null } : e
      );
    }
    if (cleanBookingIds.length > 0) {
      const idSet = new Set(cleanBookingIds);
      store.bookings_passes = store.bookings_passes.filter(
        (b) => !idSet.has(b.id)
      );
    }
    store.organizers = store.organizers.filter((o) => o.id !== organizerId);
    writeLocalStore(store);
    return { ok: true };
  }

  // 2. Հյուրի ջնջում (ջնջում է իր մասնակցությունները bookings_passes-ից)
  const targetIds =
    cleanBookingIds.length > 0
      ? cleanBookingIds
      : input.userId.startsWith("guest:")
      ? [input.userId.slice(6)]
      : [];

  if (targetIds.length === 0) {
    return { ok: false };
  }

  if (isPostgresConfigured()) {
    const pool = await ensurePostgresReady();
    await pool.query(
      "delete from public.bookings_passes where id = any($1::text[])",
      [targetIds]
    );
    return { ok: true };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    await sb.from("bookings_passes").delete().in("id", targetIds);
    return { ok: true };
  }

  const store = readLocalStore();
  const idSet = new Set(targetIds);
  store.bookings_passes = store.bookings_passes.filter((b) => !idSet.has(b.id));
  writeLocalStore(store);
  return { ok: true };
}
