import crypto from "crypto";
import {
  AdminBookingView,
  BookingPass,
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

export async function getEventBySlug(
  slug: string
): Promise<EventWithAvailability | null> {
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
  theme_preset?: EventThemePreset;
  title: string;
  description: string;
  event_date: string;
  location_name: string;
  map_url?: string;
  is_public?: boolean;
  total_capacity: number;
  table_capacity?: number;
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
  // Իրական ստեղծվող բոլոր իրադարձություններն ու հրավիրատոմսերը չեն ցուցադրվում հարթակի գլխավոր էջում (միայն եզակի հղումով)
  const isPublic = false;
  const themePreset = sanitizeThemePreset(input.theme_preset);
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
  const slug = createCleanSlug(input.title);
  const manageToken = generateManageToken();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data: created, error } = await sb
      .from("events")
      .insert({
        owner_id: input.owner_id || null,
        organizer_id: input.organizer_id || null,
        manage_token: manageToken,
        slug,
        mode: input.mode,
        theme_preset: themePreset,
        title: input.title.trim(),
        description: (input.description || "").trim(),
        event_date: new Date(input.event_date).toISOString(),
        location_name: input.location_name.trim(),
        map_url: (input.map_url || "").trim(),
        is_public: isPublic,
        is_demo: false,
        total_capacity: effectiveCapacity,
        table_capacity: tableCapacity,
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
    slug,
    mode: input.mode,
    theme_preset: themePreset,
    title: input.title.trim(),
    description: (input.description || "").trim(),
    event_date: new Date(input.event_date).toISOString(),
    location_name: input.location_name.trim(),
    map_url: (input.map_url || "").trim(),
    is_public: isPublic,
    is_demo: false,
    total_capacity: effectiveCapacity,
    table_capacity: tableCapacity,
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
  slotLabel: string | null
): PublicPassItem {
  // ԿԱՐԵՎՈՐ — guest_contact, table_number և seat_number դաշտերը դիտավորյալ բացակայում են,
  // որպեսզի հյուրի հեռախոսահամարը մնա փակ, իսկ կազմակերպիչը կարողանա ցանկացած պահի փոխել նստեցման պլանը։
  return {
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
}

export async function getPublicPassByCode(
  passCode: string
): Promise<PublicPassView | null> {
  const normalized = passCode.trim().toUpperCase();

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
      slotLabel
    );
    const siblingItems = siblingList.map((b) =>
      mapBookingToPublicPassItem(b, slotLabel)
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

  const primaryItem = mapBookingToPublicPassItem(booking, slotLabel);
  const siblingItems = (siblingList.length > 0 ? siblingList : [booking]).map(
    (b) => mapBookingToPublicPassItem(b, slotLabel)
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
          `«${effectiveTable}, Աթոռ № ${effectiveSeat}» տեղն արդեն զբաղված է (${conflict.guest_name})։ Խնդրում ենք ընտրել այլ աթոռ։`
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
      await sb
        .from("bookings_passes")
        .update(seatUpdate)
        .eq("id", bookingId);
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
        `«${effectiveTable}, Աթոռ № ${effectiveSeat}» տեղն արդեն զբաղված է (${conflict.guest_name})։ Խնդրում ենք ընտրել այլ աթոռ։`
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

  if (!cleanName || !normalizedContact || input.password.length < 4) {
    throw new Error(
      "Խնդրում ենք լրացնել անունը, կապի տվյալը և առնվազն 4 նիշանոց գաղտնաբառ կամ PIN։"
    );
  }

  const passwordHash = hashOrganizerPassword(input.password);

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
    table_capacity?: number;
    theme_preset?: EventThemePreset;
    payment_details?: string;
    organizer_telegram?: string;
  }
): Promise<boolean> {
  const cleanUpdates: Partial<PortalEvent> = {};
  if (updates.table_capacity !== undefined) {
    cleanUpdates.table_capacity = Math.max(
      1,
      Math.min(50, Math.floor(updates.table_capacity))
    );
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

  if (Object.keys(cleanUpdates).length === 0) return true;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { error } = await sb
      .from("events")
      .update(cleanUpdates)
      .eq("id", eventId);
    return !error;
  }

  const store = readLocalStore();
  const idx = store.events.findIndex((e) => e.id === eventId);
  if (idx === -1) return false;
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
    default_payment_details?: string;
    telegram_target?: string;
  }
): Promise<PublicOrganizer | null> {
  const cleanUpdates: Partial<Organizer> = {};
  if (updates.default_payment_details !== undefined) {
    cleanUpdates.default_payment_details =
      updates.default_payment_details.trim();
  }
  if (updates.telegram_target !== undefined) {
    cleanUpdates.telegram_target = updates.telegram_target.trim();
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseServerClient()!;
    const { data, error } = await sb
      .from("organizers")
      .update(cleanUpdates)
      .eq("id", organizerId)
      .select("*")
      .maybeSingle();
    if (error || !data) return null;
    return toPublicOrganizer(data as Organizer);
  }

  const store = readLocalStore();
  const idx = store.organizers.findIndex((o) => o.id === organizerId);
  if (idx === -1) return null;
  store.organizers[idx] = { ...store.organizers[idx], ...cleanUpdates };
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
