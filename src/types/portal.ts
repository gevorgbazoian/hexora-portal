export type EventMode = "invitation" | "ticket_slot";
export type OrganizerTrack = "personal_celebrations" | "events_slots";
export type EventCategory =
  | "wedding"
  | "birthday_boy"
  | "birthday_girl"
  | "baptism"
  | "atamhatik"
  | "army_party"
  | "personal_other"
  | "private_party"
  | "club"
  | "corporate"
  | "concert_show"
  | "event_other";
export type EventThemePreset =
  | "classic_aristocratic"
  | "warm_family"
  | "evening_night";
export type RsvpStatus = "attending" | "declined";
export type PaymentStatus = "free" | "pending" | "paid" | "rejected";
export type PassStatus = "pending" | "active" | "used";

export interface Organizer {
  id: string;
  name: string;
  contact: string; // normalized phone or email
  branch_track: OrganizerTrack;
  default_payment_details: string;
  telegram_target: string; // numeric chat ID կամ @username
  password_hash: string;
  created_at: string;
}

export interface PublicOrganizer {
  id: string;
  name: string;
  contact: string;
  branch_track: OrganizerTrack;
  default_payment_details: string;
  telegram_target: string;
  created_at: string;
}

export interface ScheduleItem {
  time: string;
  title: string;
  location: string;
  map_url?: string;
}

export interface PortalEvent {
  id: string;
  owner_id: string | null;
  organizer_id: string | null;
  manage_token: string;
  manage_pin?: string;
  slug: string;
  mode: EventMode;
  event_category?: EventCategory;
  dress_code?: string;
  age_restriction?: string;
  theme_preset: EventThemePreset;
  title: string;
  description: string;
  event_date: string; // ISO string
  location_name: string;
  map_url: string;
  cover_image_url?: string;
  is_public: boolean;
  is_demo: boolean;
  total_capacity: number;
  tables_count?: number;
  table_names?: string[];
  table_capacity: number;
  allow_multi_guest?: boolean;
  price_amd: number;
  service_fee_amd: number;
  payment_details: string;
  organizer_telegram: string;
  schedule_items?: ScheduleItem[];
  created_at: string;
}

export interface EventSlot {
  id: string;
  event_id: string;
  slot_label: string;
  capacity: number;
}

export interface SlotWithAvailability extends EventSlot {
  reserved_count: number;
  remaining_count: number;
}

export interface EventWithAvailability extends PortalEvent {
  slots: SlotWithAvailability[];
  reserved_count: number;
  remaining_count: number;
}

export interface BookingPass {
  id: string;
  event_id: string;
  slot_id: string | null;
  group_code: string; // Ընդհանուր պատվերի կոդ (օր․՝ HEX-2350)
  guest_index: number; // 1, 2, 3...
  group_size: number; // Ընդհանուր անցագրերի քանակը տվյալ պատվերում
  order_code: string; // Անհատական կոդ (օր․՝ HEX-2350-1 կամ HEX-2350)
  pass_code: string;
  guest_name: string;
  guest_contact: string;
  guests_count: number; // 1 հյուր = 1 անցագիր
  rsvp_status: RsvpStatus;
  wish_text: string;
  table_number: string | null;
  seat_number: string | null;
  payment_status: PaymentStatus;
  receipt_url: string | null;
  locked_until: string | null;
  pass_status: PassStatus;
  checked_in_at: string | null;
  created_at: string;
}

export interface PublicPassItem {
  id: string;
  group_code: string;
  guest_index: number;
  group_size: number;
  order_code: string;
  pass_code: string;
  guest_name: string;
  guests_count: number;
  rsvp_status: RsvpStatus;
  wish_text: string;
  // Սեղան/աթոռ դաշտերը չեն ուղարկվում /p/:code էջում, բայց կարող են ներառվել հյուրի վերադարձի դիտման մեջ (/e/:slug)
  table_number?: string | null;
  seat_number?: string | null;
  payment_status: PaymentStatus;
  locked_until: string | null;
  pass_status: PassStatus;
  checked_in_at: string | null;
  slot_label: string | null;
}

/**
 * Հանրային անցագրի տվյալներ (/p/:code):
 * ԿԱՐԵՎՈՐ — այստեղ ԵՐԲԵՔ չի ներառվում guest_contact (հեռախոսահամարը):
 */
export interface PublicPassView extends PublicPassItem {
  sibling_passes: PublicPassItem[];
  event: {
    id: string;
    slug: string;
    mode: EventMode;
    theme_preset?: EventThemePreset;
    title: string;
    event_date: string;
    location_name: string;
    map_url: string;
    price_amd: number;
    service_fee_amd: number;
  };
}

export interface AdminBookingView extends BookingPass {
  event_title: string;
  event_mode: EventMode;
  event_slug: string;
  slot_label: string | null;
  total_amount_amd: number;
}

export interface AdminUserEventSummary {
  id: string;
  title: string;
  slug: string;
  manage_token: string;
  manage_pin?: string;
  mode: EventMode;
  created_at: string;
}

export interface AdminUserParticipationSummary {
  booking_id: string;
  event_title: string;
  event_slug: string;
  order_code: string;
  pass_code: string;
  rsvp_status: RsvpStatus;
  payment_status: PaymentStatus;
  pass_status: PassStatus;
  table_number: string | null;
  seat_number: string | null;
  created_at: string;
}

export interface AdminUserRecord {
  id: string;
  role: "organizer" | "guest";
  name: string;
  contact: string;
  phone: string;
  email: string;
  branch_track?: OrganizerTrack;
  telegram_target?: string;
  created_at: string;
  events: AdminUserEventSummary[];
  participations: AdminUserParticipationSummary[];
}

export interface UserProfileParticipation {
  booking_id: string;
  event_id: string;
  event_title: string;
  event_slug: string;
  event_date: string;
  event_location: string;
  event_mode: EventMode;
  order_code: string;
  pass_code: string;
  guest_name: string;
  guest_contact: string;
  wish_text: string;
  rsvp_status: RsvpStatus;
  payment_status: PaymentStatus;
  pass_status: PassStatus;
  table_number: string | null;
  seat_number: string | null;
  created_at: string;
}

export interface UserProfileSnapshot {
  role: "organizer" | "guest";
  organizer: PublicOrganizer | null;
  name: string;
  contact: string;
  created_events: AdminUserEventSummary[];
  participations: UserProfileParticipation[];
}
