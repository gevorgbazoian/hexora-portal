import {
  BookingPass,
  EventSlot,
  Organizer,
  PortalEvent,
} from "@/types/portal";

export interface LocalDatabaseState {
  organizers: Organizer[];
  events: PortalEvent[];
  slots: EventSlot[];
  bookings_passes: BookingPass[];
}

export function createInitialSeedData(): LocalDatabaseState {
  const now = new Date();
  const weddingDate = new Date(now.getTime() + 24 * 24 * 60 * 60 * 1000);
  weddingDate.setHours(14, 30, 0, 0);

  const workshopDate = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);
  workshopDate.setHours(18, 0, 0, 0);

  const jazzDate = new Date(now.getTime() + 11 * 24 * 60 * 60 * 1000);
  jazzDate.setHours(20, 0, 0, 0);

  const events: PortalEvent[] = [
    {
      id: "evt-wedding-aram-ani",
      owner_id: "local-organizer",
      organizer_id: null,
      manage_token: "mng-aram-ani-harsaniq-7492a8",
      manage_pin: "2026",
      slug: "aram-ani-harsaniq",
      mode: "invitation",
      event_category: "wedding",
      dress_code: "Երեկոյան դասական",
      age_restriction: "",
      theme_preset: "classic_aristocratic",
      title: "Արամի և Անիի Հարսանիք",
      description:
        "Սիրելի հարազատներ և ընկերներ, սրտանց հրավիրում ենք կիսելու մեր կյանքի ամենաերջանիկ ու լուսավոր օրը։ Ձեր ներկայությունը մեր տոնի ամենաթանկ զարդն է։",
      event_date: weddingDate.toISOString(),
      location_name: "Դվին Հոլլ, Պարոնյան 40, Երևան",
      map_url:
        "https://www.google.com/maps/search/?api=1&query=Dvin+Music+Hall+Yerevan",
      is_public: false,
      is_demo: true,
      total_capacity: 180,
      tables_count: 18,
      table_names: [],
      table_capacity: 10,
      allow_multi_guest: true,
      price_amd: 0,
      service_fee_amd: 0,
      payment_details: "",
      organizer_telegram: "",
      schedule_items: [
        {
          time: "14:30",
          title: "Պսակադրություն՝ Եկեղեցի",
          location: "Սուրբ Գայանե եկեղեցի, Վաղարշապատ",
          map_url:
            "https://www.google.com/maps/search/?api=1&query=Saint+Gayane+Church+Vagharshapat",
        },
        {
          time: "17:30",
          title: "Հարսանեկան հանդիսություն՝ Սրահ",
          location: "Դվին Հոլլ, Պարոնյան 40, Երևան",
          map_url:
            "https://www.google.com/maps/search/?api=1&query=Dvin+Music+Hall+Yerevan",
        },
      ],
      created_at: now.toISOString(),
    },
    {
      id: "evt-pottery-wine",
      owner_id: "local-organizer",
      organizer_id: null,
      manage_token: "mng-kavagortsutyun-gini-8315b4",
      manage_pin: "1042",
      slug: "kavagortsutyun-ev-gini",
      mode: "ticket_slot",
      event_category: "event_other",
      dress_code: "",
      age_restriction: "18+",
      theme_preset: "warm_family",
      title: "Կավագործության և գինու երեկո",
      description:
        "Ջերմ ստեղծագործական հանդիպում Երևանի սրտում։ Փորձառու վարպետի ուղեկցությամբ կպատրաստեք Ձեր սեփական կավե գավաթը՝ վայելելով հայկական ընտիր գինի և հանգիստ երաժշտություն։",
      event_date: workshopDate.toISOString(),
      location_name: "Սարյան Արվեստանոց, Սարյան 16, Երևան",
      map_url:
        "https://www.google.com/maps/search/?api=1&query=Saryan+Street+16+Yerevan",
      is_public: true,
      is_demo: true,
      total_capacity: 24,
      tables_count: 4,
      table_names: [],
      table_capacity: 6,
      allow_multi_guest: true,
      price_amd: 12000,
      service_fee_amd: 0,
      payment_details:
        "Իդրամ՝ 104829510\nԱմերիաբանկ քարտ՝ 4052 5500 1842 9012 (Անահիտ Մ․)",
      organizer_telegram: "",
      schedule_items: [],
      created_at: now.toISOString(),
    },
    {
      id: "evt-yerevan-jazz",
      owner_id: "local-organizer",
      organizer_id: null,
      manage_token: "mng-jazayin-ereko-taniqum-9146c2",
      manage_pin: "1088",
      slug: "jazayin-ereko-taniqum",
      mode: "ticket_slot",
      event_category: "private_party",
      dress_code: "Smart Casual / Evening",
      age_restriction: "18+",
      theme_preset: "evening_night",
      title: "Ջազային երեկո Երևանի տանիքում",
      description:
        "Սահմանափակ տեղերով փակ երաժշտական երեկո՝ կենդանի սաքսոֆոնի հնչյունների և Երևանի երեկոյան լույսերի ներքո։ Ամրագրեք Ձեր տեղը նախապես։",
      event_date: jazzDate.toISOString(),
      location_name: "Կասկադ Տեռասա, Թամանյան 10, Երևան",
      map_url:
        "https://www.google.com/maps/search/?api=1&query=Cascade+Complex+Yerevan",
      is_public: true,
      is_demo: true,
      total_capacity: 36,
      tables_count: 9,
      table_names: [],
      table_capacity: 4,
      allow_multi_guest: true,
      price_amd: 8500,
      service_fee_amd: 500,
      payment_details:
        "Իդրամ՝ 104829510\nԻնեկոբանկ քարտ՝ 5406 8800 4120 7734 (Դավիթ Գ․)",
      organizer_telegram: "",
      schedule_items: [],
      created_at: now.toISOString(),
    },
  ];

  const slots: EventSlot[] = [
    {
      id: "slot-pottery-1",
      event_id: "evt-pottery-wine",
      slot_label: "18:00 - 19:30",
      capacity: 12,
    },
    {
      id: "slot-pottery-2",
      event_id: "evt-pottery-wine",
      slot_label: "20:00 - 21:30",
      capacity: 12,
    },
  ];

  // 1 հյուր = 1 անհատական QR անցագիր
  const bookings_passes: BookingPass[] = [
    {
      id: "bk-sample-wedding-1",
      event_id: "evt-wedding-aram-ani",
      slot_id: null,
      group_code: "HEX-1007",
      guest_index: 1,
      group_size: 2,
      order_code: "HEX-1007-1",
      pass_code: "HPARAM07A",
      guest_name: "Արմեն Սարգսյան",
      guest_contact: "+374 91 44 55 66",
      guests_count: 1,
      rsvp_status: "attending",
      wish_text:
        "Անսահման սեր, խաղաղություն և լուսավոր տարիներ Ձեր գեղեցիկ ընտանիքին։",
      table_number: "Սեղան № 7",
      seat_number: "1",
      payment_status: "free",
      receipt_url: null,
      locked_until: null,
      pass_status: "active",
      checked_in_at: null,
      created_at: now.toISOString(),
    },
    {
      id: "bk-sample-wedding-2",
      event_id: "evt-wedding-aram-ani",
      slot_id: null,
      group_code: "HEX-1007",
      guest_index: 2,
      group_size: 2,
      order_code: "HEX-1007-2",
      pass_code: "HPARAM07B",
      guest_name: "Անի Սարգսյան",
      guest_contact: "+374 91 44 55 66",
      guests_count: 1,
      rsvp_status: "attending",
      wish_text:
        "Անսահման սեր, խաղաղություն և լուսավոր տարիներ Ձեր գեղեցիկ ընտանիքին։",
      table_number: "Սեղան № 7",
      seat_number: "2",
      payment_status: "free",
      receipt_url: null,
      locked_until: null,
      pass_status: "active",
      checked_in_at: null,
      created_at: now.toISOString(),
    },
    {
      id: "bk-sample-workshop-1",
      event_id: "evt-pottery-wine",
      slot_id: "slot-pottery-1",
      group_code: "HEX-1042",
      guest_index: 1,
      group_size: 2,
      order_code: "HEX-1042-1",
      pass_code: "HPWINE42A",
      guest_name: "Նարե Հովհաննիսյան",
      guest_contact: "+374 94 22 11 00",
      guests_count: 1,
      rsvp_status: "attending",
      wish_text: "",
      table_number: "Սեղան № 3",
      seat_number: "1",
      payment_status: "paid",
      receipt_url: null,
      locked_until: null,
      pass_status: "active",
      checked_in_at: null,
      created_at: now.toISOString(),
    },
    {
      id: "bk-sample-workshop-2",
      event_id: "evt-pottery-wine",
      slot_id: "slot-pottery-1",
      group_code: "HEX-1042",
      guest_index: 2,
      group_size: 2,
      order_code: "HEX-1042-2",
      pass_code: "HPWINE42B",
      guest_name: "Լիլիթ Հովհաննիսյան",
      guest_contact: "+374 94 22 11 00",
      guests_count: 1,
      rsvp_status: "attending",
      wish_text: "",
      table_number: "Սեղան № 3",
      seat_number: "2",
      payment_status: "paid",
      receipt_url: null,
      locked_until: null,
      pass_status: "active",
      checked_in_at: null,
      created_at: now.toISOString(),
    },
    {
      id: "bk-sample-jazz-1",
      event_id: "evt-yerevan-jazz",
      slot_id: null,
      group_code: "HEX-1088",
      guest_index: 1,
      group_size: 1,
      order_code: "HEX-1088",
      pass_code: "HPJAZZ88",
      guest_name: "Տիգրան Մանուկյան",
      guest_contact: "@tigran_m",
      guests_count: 1,
      rsvp_status: "attending",
      wish_text: "",
      table_number: null,
      seat_number: null,
      payment_status: "pending",
      receipt_url: null,
      locked_until: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
      pass_status: "pending",
      checked_in_at: null,
      created_at: now.toISOString(),
    },
  ];

  return { organizers: [], events, slots, bookings_passes };
}
