import { EventCategory, EventMode, EventThemePreset, ScheduleItem } from "@/types/portal";

export interface EventCategoryConfig {
  id: EventCategory;
  mode: EventMode;
  label: string;
  shortLabel: string;
  titlePlaceholder: string;
  locationPlaceholder: string;
  descriptionPlaceholder: string;
  defaultTheme: EventThemePreset;
  defaultTables: number;
  defaultSeatsPerTable: number;
  defaultPriceAmd: number;
  showSchedule: boolean;
  defaultSchedule: ScheduleItem[];
  showDressCode: boolean;
  dressCodePlaceholder?: string;
  showAgeRestriction: boolean;
  defaultAgeRestriction?: string;
  showPricing: boolean;
  showHonoreeHint?: string;
  organizerInviteTemplates: string[];
  guestWishTemplates: string[];
}

export const PERSONAL_CATEGORIES: EventCategoryConfig[] = [
  {
    id: "wedding",
    mode: "invitation",
    label: "Հարսանիք",
    shortLabel: "Հարսանիք",
    titlePlaceholder: "Օրինակ՝ Արամի և Անիի Հարսանիք",
    locationPlaceholder: "Օրինակ՝ Դվին Հոլլ, Պարոնյան 40, Երևան",
    descriptionPlaceholder: "Սիրելի հարազատներ և ընկերներ, սրտանց հրավիրում ենք կիսելու մեր լուսավոր օրը...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 15,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "14:30", title: "Պսակադրություն՝ Եկեղեցի", location: "" },
      { time: "17:30", title: "Հարսանեկան հանդիսություն՝ Սրահ", location: "" },
    ],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Երեկոյան դասական (ըստ ցանկության)",
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Սիրելի հարազատներ և ընկերներ, սրտանց հրավիրում ենք կիսելու մեր կյանքի ամենաերջանիկ ու լուսավոր օրը։ Ձեր ներկայությունը մեր տոնի ամենաթանկ զարդն է։",
      "Մեծ սիրով և ուրախությամբ հրավիրում ենք Ձեզ մեր հարսանյաց հանդիսությանը։ Խնդրում ենք հաստատել Ձեր մասնակցությունը՝ սեղանները նախապես կազմակերպելու համար։",
      "Երկու սիրտ, մեկ ճանապարհ։ Սպասում ենք Ձեզ մեր տոնական երեկոյին՝ միասին նշելու մեր նոր ընտանիքի ծնունդը։",
    ],
    guestWishTemplates: [
      "Սրտանց շնորհավորում ենք։ Մաղթում ենք անսահման սեր, խաղաղություն և լուսավոր տարիներ Ձեր գեղեցիկ ընտանիքին։",
      "Շատ ուրախ ենք Ձեր համար։ Սիրով ներկա կլինենք ու միասին կնշենք այս հրաշալի օրը։",
      "Թող Ձեր տունը միշտ լի լինի ջերմությամբ, ժպիտներով ու բարեկեցությամբ։ Մինչ շուտափույթ հանդիպում։",
    ],
  },
  {
    id: "birthday_boy",
    mode: "invitation",
    label: "Ծնունդ (Տղայի)",
    shortLabel: "Ծնունդ • Տղայի",
    titlePlaceholder: "Օրինակ՝ Դավիթի ծննդյան տոնը",
    locationPlaceholder: "Օրինակ՝ Լիվինգսթոն ռեստորան, Երևան",
    descriptionPlaceholder: "Սիրով հրավիրում ենք միասին նշելու Դավիթի ծննդյան օրը...",
    defaultTheme: "evening_night",
    defaultTables: 6,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Smart Casual (ըստ ցանկության)",
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Սիրելի ընկերներ և հարազատներ, մեծ ուրախությամբ հրավիրում ենք միասին նշելու ծննդյանս օրը։ Սպասում եմ բոլորիդ լավ տրամադրությամբ։",
      "Եկեք միասին անցկացնենք ջերմ ու անմոռանալի երեկո՝ լավ երաժշտությամբ և ընկերական մթնոլորտում։ Հաստատեք Ձեր գալը այստեղ։",
      "Սիրով հրավիրում ենք մեր փոքրիկի ծննդյան տոնին։ Ձեր ներկայությունը մեծ ուրախություն կպարգևի բոլորիս։",
    ],
    guestWishTemplates: [
      "Ծնունդդ շնորհավոր։ Մաղթում եմ քաջ առողջություն, մեծ հաջողություններ և անսպառ ուրախություն։",
      "Սիրով կգանք շնորհավորելու և միասին լավ ժամանակ անցկացնելու։",
      "Թող նոր տարին բերի միայն լուսավոր օրեր ու իրականացված նպատակներ։",
    ],
  },
  {
    id: "birthday_girl",
    mode: "invitation",
    label: "Ծնունդ (Աղջկա)",
    shortLabel: "Ծնունդ • Աղջկա",
    titlePlaceholder: "Օրինակ՝ Անիի ծննդյան երեկոն",
    locationPlaceholder: "Օրինակ՝ Շերեփ ռեստորան, Ամիրյան 1, Երևան",
    descriptionPlaceholder: "Սիրով հրավիրում ենք միասին նշելու Անիի ծննդյան օրը...",
    defaultTheme: "warm_family",
    defaultTables: 6,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Տոնական / Cocktail (ըստ ցանկության)",
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Սիրելիներս, մեծ ջերմությամբ հրավիրում եմ միասին նշելու իմ ծննդյան երեկոն։ Կսպասեմ բոլորիդ գեղեցիկ ժպիտներով։",
      "Սիրով հրավիրում ենք մեր գեղեցկուհու ծննդյան տոնին։ Եկեք միասին դարձնենք այս օրը հեքիաթային ու հիշարժան։",
      "Ուրախ կլինեմ տեսնել Ձեզ իմ տոնական երեկոյին։ Խնդրում եմ նախապես հաստատել մասնակցությունը։",
    ],
    guestWishTemplates: [
      "Ծնունդդ շնորհավոր։ Մաղթում եմ անսահման երջանկություն, սեր և միշտ փայլուն ժպիտ։",
      "Շնորհակալություն հրավերի համար, մեծ սիրով ներկա կլինենք։",
      "Թող քո բոլոր գեղեցիկ երազանքներն իրականանան։ Մինչ շուտափույթ հանդիպում։",
    ],
  },
  {
    id: "baptism",
    mode: "invitation",
    label: "Կնունք",
    shortLabel: "Կնունք",
    titlePlaceholder: "Օրինակ՝ Փոքրիկ Նարեկի Սուրբ Մկրտությունը",
    locationPlaceholder: "Օրինակ՝ Ֆլորենս ռեստորան, Բարբյուսի 64, Երևան",
    descriptionPlaceholder: "Սիրով հրավիրում ենք ներկա գտնվելու մեր փոքրիկի Սուրբ Մկրտության արարողությանը...",
    defaultTheme: "warm_family",
    defaultTables: 8,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "14:00", title: "Սուրբ Մկրտություն՝ Եկեղեցի", location: "" },
      { time: "16:30", title: "Տոնական խնջույք՝ Ռեստորան", location: "" },
    ],
    showDressCode: false,
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Սիրելի հարազատներ և բարեկամներ, սրտանց հրավիրում ենք ներկա գտնվելու մեր փոքրիկի Սուրբ Մկրտության արարողությանը և տոնական խնջույքին։",
      "Մեծ ուրախությամբ հրավիրում ենք կիսելու մեր ընտանիքի լուսավոր օրը՝ մեր փոքրիկի Սուրբ Մկրտությունը։ Ձեր ներկայությունը մեծ օրհնություն է մեզ համար։",
      "Սիրով սպասում ենք Ձեզ եկեղեցում և տոնական սրահում՝ միասին նշելու մեր փոքրիկի մկրտության օրը։",
    ],
    guestWishTemplates: [
      "Շնորհավոր Սուրբ Մկրտությունը։ Աստծո օրհնությունը միշտ ուղեկցի Ձեր փոքրիկին ողջ կյանքի ընթացքում։",
      "Առողջ, երջանիկ ու բախտավոր մեծանա։ Սիրով ներկա կլինենք այս լուսավոր օրը։",
      "Շնորհակալություն հրավերի համար։ Թող միշտ պահպանված ու օրհնված լինի Ձեր ընտանիքը։",
    ],
  },
  {
    id: "atamhatik",
    mode: "invitation",
    label: "Ատամհատիկ",
    shortLabel: "Ատամհատիկ",
    titlePlaceholder: "Օրինակ՝ Փոքրիկ Մարիամի Ատամհատիկը",
    locationPlaceholder: "Օրինակ՝ Մամա Ջան սրահ, Երևան",
    descriptionPlaceholder: "Եկեք միասին տեսնենք, թե ինչ մասնագիտություն կընտրի մեր փոքրիկը...",
    defaultTheme: "warm_family",
    defaultTables: 5,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: false,
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Մեր փոքրիկի առաջին ատամիկն արդեն դուրս է եկել։ Սիրով հրավիրում ենք միասին տեսնելու՝ ինչ մասնագիտություն կընտրի մեր հրաշքը։",
      "Սիրելի հարազատներ և ընկերներ, մեծ ուրախությամբ հրավիրում ենք մեր փոքրիկի ատամհատիկի տոնական երեկոյին։",
      "Եկեք միասին ուրախանանք ու նշենք մեր փոքրիկի առաջին մեծ տոնը։ Սպասում ենք բոլորիդ սիրով։",
    ],
    guestWishTemplates: [
      "Շնորհավոր փոքրիկի առաջին ատամիկը։ Առողջ, խելացի ու բախտավոր բալիկ մեծանա։",
      "Մեծ սիրով կգանք՝ տեսնելու մեր փոքրիկի ընտրած մասնագիտությունը։",
      "Թող փոքրիկի կյանքը լի լինի անսահման ժպիտներով ու հաջողություններով։",
    ],
  },
  {
    id: "army_party",
    mode: "invitation",
    label: "Բանակի քեֆ",
    shortLabel: "Բանակի քեֆ",
    titlePlaceholder: "Օրինակ՝ Տիգրանի բանակի ճանապարհման երեկոն",
    locationPlaceholder: "Օրինակ՝ Հրազդան սրահ, Երևան",
    descriptionPlaceholder: "Սիրելի հարազատներ և ընկերներ, հրավիրում ենք միասին ճանապարհելու բարի ծառայության...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 10,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "17:00", title: "Տոնական սրահ", location: "" },
    ],
    showDressCode: false,
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Սիրելի հարազատներ և ընկերներ, սրտանց հրավիրում ենք միասին ճանապարհելու մեր զինվորին բարի և խաղաղ ծառայության։",
      "Մեծ պատվով և ջերմությամբ սպասում ենք Ձեզ մեր տոնական երեկոյին՝ միասին մաղթելու բարի ծառայություն և անփորձանք վերադարձ։",
      "Ձեր ներկայությունն ու բարի խոսքերը շատ կարևոր են մեր ընտանիքի համար։ Հաստատեք Ձեր մասնակցությունը այստեղ։",
    ],
    guestWishTemplates: [
      "Բարի ծառայություն և անփորձանք, խաղաղ վերադարձ։ Աստված պահապան մեր զինվորին։",
      "Սիրով կգանք միասին ճանապարհելու և բարի ծառայություն մաղթելու։",
      "Խաղաղ երկինք, ամուր կամք ու շուտափույթ վերադարձ հարազատ տուն։",
    ],
  },
  {
    id: "personal_other",
    mode: "invitation",
    label: "Այլ",
    shortLabel: "Անձնական տոն",
    titlePlaceholder: "Օրինակ՝ Ընտանեկան տոնական հանդիպում",
    locationPlaceholder: "Օրինակ՝ Ռեստորանի կամ սրահի հասցեն",
    descriptionPlaceholder: "Գրեք Ձեր ջերմ հրավերի խոսքը հյուրերին...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 6,
    defaultSeatsPerTable: 10,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Ըստ ցանկության",
    showAgeRestriction: false,
    showPricing: false,
    organizerInviteTemplates: [
      "Սիրելի հարազատներ և ընկերներ, մեծ ուրախությամբ հրավիրում ենք միասին նշելու մեր տոնական օրը։",
      "Սպասում ենք Ձեզ ջերմ ու հիշարժան երեկոյի։ Խնդրում ենք նախապես հաստատել Ձեր ներկայությունը։",
      "Ձեր ներկայությունը մեր տոնի ամենակարևոր մասն է։ Մինչ շուտափույթ հանդիպում։",
    ],
    guestWishTemplates: [
      "Շնորհակալություն հրավերի համար, մեծ սիրով ներկա կլինենք։",
      "Սրտանց շնորհավորում ենք և մաղթում ամենալավն ու բարին։",
      "Ուրախությամբ կմիանանք Ձեր գեղեցիկ տոնին։",
    ],
  },
];

export const ENTERTAINMENT_CATEGORIES: EventCategoryConfig[] = [
  {
    id: "private_party",
    mode: "ticket_slot",
    label: "Փակ երեկո (Private Party)",
    shortLabel: "Private Party",
    titlePlaceholder: "Օրինակ՝ Փակ երեկո Երևանի տանիքում",
    locationPlaceholder: "Օրինակ՝ Կասկադ Տեռասա, Թամանյան 10, Երևան",
    descriptionPlaceholder: "Սահմանափակ տեղերով փակ երեկո՝ կենդանի երաժշտությամբ և հատուկ մթնոլորտով...",
    defaultTheme: "evening_night",
    defaultTables: 6,
    defaultSeatsPerTable: 6,
    defaultPriceAmd: 10000,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ All Black / Evening Chic",
    showAgeRestriction: true,
    defaultAgeRestriction: "18+",
    showPricing: true,
    organizerInviteTemplates: [
      "Սահմանափակ տեղերով փակ երեկո՝ յուրահատուկ մթնոլորտով, ընտրված երաժշտությամբ և արագ QR մուտքով։ Ամրագրեք Ձեր տեղը նախապես։",
      "Հատուկ փակ հանդիպում միայն հրավիրվածների համար։ Մուտքը՝ անվանական QR անցագրով։",
      "Եկեք միասին վայելելու գեղեցիկ երեկո, լավ երաժշտություն և ընկերական մթնոլորտ։ Տեղերը խիստ սահմանափակ են։",
    ],
    guestWishTemplates: [
      "Շնորհակալություն հրավերի համար, անհամբեր սպասում ենք երեկոյին։",
      "Ամրագրեցինք մեր տեղերը, մինչ շուտափույթ հանդիպում։",
      "Հիանալի նախաձեռնություն է, սիրով ներկա կլինենք։",
    ],
  },
  {
    id: "club",
    mode: "ticket_slot",
    label: "Ակումբային (Club)",
    shortLabel: "Club Night",
    titlePlaceholder: "Օրինակ՝ Midnight Gold • DJ Night",
    locationPlaceholder: "Օրինակ՝ Ակումբի անունը և հասցեն, Երևան",
    descriptionPlaceholder: "Գիշերային DJ սեթ, VIP սեղաններ և արագ QR մուտք...",
    defaultTheme: "evening_night",
    defaultTables: 10,
    defaultSeatsPerTable: 6,
    defaultPriceAmd: 8000,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Smart / Face Control",
    showAgeRestriction: true,
    defaultAgeRestriction: "21+",
    showPricing: true,
    organizerInviteTemplates: [
      "Գիշերային DJ սեթ, հզոր ձայն, VIP սեղաններ և մուտք առանց հերթերի՝ QR անցագրով։ Ամրագրեք նախապես։",
      "Հատուկ ակումբային գիշեր սահմանափակ մասնակիցների համար։ Գործում է Dress code և Face Control։",
      "Պատրաստվեք անմոռանալի գիշերի։ Ամրագրեք Ձեր մուտքը կամ սեղանը և ստացեք QR անցագիրն անմիջապես։",
    ],
    guestWishTemplates: [
      "Ամրագրեցինք, անհամբեր սպասում ենք գիշերային սեթին։",
      "Կհանդիպենք մուտքի մոտ, շնորհակալություն։",
      "Խնդրում ենք հնարավորության դեպքում միասին տեղավորել մեր խմբին։",
    ],
  },
  {
    id: "corporate",
    mode: "ticket_slot",
    label: "Կորպորատիվ",
    shortLabel: "Կորպորատիվ",
    titlePlaceholder: "Օրինակ՝ Տարեվերջյան կորպորատիվ երեկո",
    locationPlaceholder: "Օրինակ՝ Ալեքսանդր հյուրանոց, Աբովյան 3/4, Երևան",
    descriptionPlaceholder: "Թիմային հանդիպում, մրցանակաբաշխություն և տոնական ընթրիք...",
    defaultTheme: "classic_aristocratic",
    defaultTables: 10,
    defaultSeatsPerTable: 8,
    defaultPriceAmd: 0,
    showSchedule: true,
    defaultSchedule: [
      { time: "18:30", title: "Հյուրերի ընդունելություն", location: "" },
      { time: "19:30", title: "Հիմնական ծրագիր", location: "" },
    ],
    showDressCode: true,
    dressCodePlaceholder: "Օրինակ՝ Business Casual / Cocktail",
    showAgeRestriction: false,
    showPricing: true,
    organizerInviteTemplates: [
      "Սիրելի գործընկերներ, սիրով հրավիրում ենք մեր թիմային կորպորատիվ երեկոյին։ Խնդրում ենք հաստատել մասնակցությունը՝ սեղանների բաշխման համար։",
      "Ամփոփենք մեր հաջողությունները միասին՝ տոնական մթնոլորտում։ Ստացեք Ձեր անհատական QR անցագիրը 1 րոպեում։",
      "Սպասում ենք ամբողջ թիմին տոնական երեկոյին՝ լավ երաժշտությամբ և հաճելի անակնկալներով։",
    ],
    guestWishTemplates: [
      "Շնորհակալություն կազմակերպման համար, սիրով ներկա կլինեմ։",
      "Հաստատեցի մասնակցությունս, մինչ շուտափույթ հանդիպում թիմի հետ։",
      "Շնորհակալություն հրավերի համար, անհամբեր սպասում եմ երեկոյին։",
    ],
  },
  {
    id: "concert_show",
    mode: "ticket_slot",
    label: "Համերգ / Շոու",
    shortLabel: "Համերգ / Շոու",
    titlePlaceholder: "Օրինակ՝ Կենդանի ջազ համերգ",
    locationPlaceholder: "Օրինակ՝ Արամ Խաչատրյան համերգասրահ, Երևան",
    descriptionPlaceholder: "Ամրագրեք Ձեր տոմսը նախապես և մուտք գործեք արագ QR անցագրով...",
    defaultTheme: "evening_night",
    defaultTables: 12,
    defaultSeatsPerTable: 4,
    defaultPriceAmd: 12000,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: false,
    showAgeRestriction: true,
    defaultAgeRestriction: "16+",
    showPricing: true,
    organizerInviteTemplates: [
      "Կենդանի երաժշտություն և անմոռանալի շոու ծրագիր։ Ամրագրեք Ձեր տոմսերը նախապես և մուտք գործեք արագ QR կոդով։",
      "Տեղերը սահմանափակ են․ ընտրեք մասնակիցների քանակը և ստացեք անվանական էլեկտրոնային անցագրերը Ձեր հեռախոսում։",
      "Հրավիրում ենք վայելելու բացառիկ համերգային երեկո։ Խնդրում ենք ներկայանալ սկզբից 15 րոպե շուտ։",
    ],
    guestWishTemplates: [
      "Անհամբեր սպասում ենք համերգին, շնորհակալություն։",
      "Տոմսերն ամրագրեցինք, հաջողություն ծրագրին։",
      "Սիրով կլինենք ներկա, մինչ հանդիպում։",
    ],
  },
  {
    id: "event_other",
    mode: "ticket_slot",
    label: "Այլ",
    shortLabel: "Միջոցառում",
    titlePlaceholder: "Օրինակ՝ Կավագործության և գինու երեկո",
    locationPlaceholder: "Օրինակ՝ Սարյան 16, Երևան",
    descriptionPlaceholder: "Միջոցառման հակիրճ նկարագրություն...",
    defaultTheme: "warm_family",
    defaultTables: 4,
    defaultSeatsPerTable: 6,
    defaultPriceAmd: 0,
    showSchedule: false,
    defaultSchedule: [],
    showDressCode: true,
    dressCodePlaceholder: "Ըստ ցանկության",
    showAgeRestriction: true,
    defaultAgeRestriction: "",
    showPricing: true,
    organizerInviteTemplates: [
      "Սիրով հրավիրում ենք մասնակցելու մեր միջոցառմանը։ Տեղերը սահմանափակ են՝ ամրագրեք նախապես և ստացեք QR անցագիր։",
      "Ջերմ հանդիպում և հետաքրքիր ծրագիր։ Հաստատեք Ձեր մասնակցությունը մի քանի վայրկյանում։",
      "Սպասում ենք Ձեզ մեր հանդիպմանը։ Հարցերի դեպքում կարող եք կապ հաստատել կազմակերպչի հետ։",
    ],
    guestWishTemplates: [
      "Շնորհակալություն հրավերի համար, սիրով կմասնակցեմ։",
      "Հաստատեցի գրանցումս, մինչ շուտափույթ հանդիպում։",
      "Հիանալի միջոցառում է, անհամբեր սպասում եմ։",
    ],
  },
];

export const ALL_EVENT_CATEGORIES: EventCategoryConfig[] = [
  ...PERSONAL_CATEGORIES,
  ...ENTERTAINMENT_CATEGORIES,
];

export const AGE_RESTRICTION_OPTIONS = [
  { value: "", label: "Առանց սահմանափակման" },
  { value: "16+", label: "16+" },
  { value: "18+", label: "18+" },
  { value: "21+", label: "21+" },
];

export function getCategoriesForMode(mode: EventMode): EventCategoryConfig[] {
  return mode === "invitation" ? PERSONAL_CATEGORIES : ENTERTAINMENT_CATEGORIES;
}

export function getEventCategoryConfig(
  category?: EventCategory | string | null,
  fallbackMode: EventMode = "invitation"
): EventCategoryConfig {
  const found = ALL_EVENT_CATEGORIES.find((c) => c.id === category);
  if (found) return found;
  return fallbackMode === "invitation"
    ? PERSONAL_CATEGORIES[0]
    : ENTERTAINMENT_CATEGORIES[0];
}

export function sanitizeEventCategory(
  raw: unknown,
  mode: EventMode
): EventCategory {
  if (typeof raw === "string") {
    const found = ALL_EVENT_CATEGORIES.find((c) => c.id === raw);
    if (found) return found.id;
  }
  return mode === "invitation" ? "wedding" : "private_party";
}

/**
 * Թվային դաշտի մաքրում՝ 0-ի ավտոմատ հեռացմամբ (բացառում է «05», «012» տեսքը)
 */
export function sanitizePositiveIntInput(
  raw: string,
  options?: { allowZero?: boolean; max?: number }
): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  // Հեռացնում ենք առաջատար զրոները («05» → «5», «000» → «0»)
  const stripped = digits.replace(/^0+(?=\d)/, "");
  if (!options?.allowZero && stripped === "0") {
    return "";
  }
  const num = Number(stripped);
  if (options?.max !== undefined && num > options.max) {
    return String(options.max);
  }
  return stripped;
}
