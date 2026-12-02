import { EventCategory, EventMode, EventThemePreset } from "@/types/portal";
import {
  EventCategoryConfig,
  getCategoriesForMode,
  getEventCategoryConfig,
} from "@/lib/event-categories";
import { EVENT_THEME_LIST, EventThemeConfig } from "@/lib/themes";
import { Locale } from "./types";

interface CategoryLocaleOverride {
  label: string;
  shortLabel: string;
  titlePlaceholder: string;
  locationPlaceholder: string;
  descriptionPlaceholder: string;
  dressCodePlaceholder?: string;
  scheduleTitles?: string[];
  organizerInviteTemplates: string[];
  guestWishTemplates: string[];
}

const CATEGORY_OVERRIDES: Record<
  Exclude<Locale, "hy">,
  Record<EventCategory, CategoryLocaleOverride>
> = {
  ru: {
    wedding: {
      label: "Свадьба",
      shortLabel: "Свадьба",
      titlePlaceholder: "Например: Свадьба Арама и Ани",
      locationPlaceholder: "Например: Dvin Hall, ул. Пароняна 40, Ереван",
      descriptionPlaceholder:
        "Дорогие родные и друзья, от всего сердца приглашаем разделить с нами самый светлый день...",
      dressCodePlaceholder: "Например: Вечерний классический (по желанию)",
      scheduleTitles: ["Венчание • Церковь", "Свадебный банкет • Зал"],
      organizerInviteTemplates: [
        "Дорогие родные и друзья! От всего сердца приглашаем вас разделить самый счастливый и светлый день нашей жизни. Ваше присутствие — лучший подарок для нас.",
        "С огромной радостью приглашаем вас на наше свадебное торжество! Пожалуйста, подтвердите участие, чтобы мы заранее подготовили для вас места.",
        "Два сердца — одна дорога. Будем счастливы видеть вас на нашем праздничном вечере в честь рождения нашей семьи!",
      ],
      guestWishTemplates: [
        "От всей души поздравляем! Желаем бесконечной любви, мира и светлых лет вашей прекрасной семье!",
        "Очень рады за вас! С удовольствием будем присутствовать и разделим этот замечательный день.",
        "Пусть ваш дом всегда будет полон тепла, улыбок и благополучия. До скорой встречи!",
      ],
    },
    birthday_boy: {
      label: "День рождения (Мужской)",
      shortLabel: "ДР • Мужской",
      titlePlaceholder: "Например: День рождения Давида",
      locationPlaceholder: "Например: Ресторан Livingston, Ереван",
      descriptionPlaceholder:
        "Приглашаем весело отметить день рождения в кругу друзей и близких...",
      dressCodePlaceholder: "Например: Smart Casual (по желанию)",
      organizerInviteTemplates: [
        "Дорогие друзья и близкие! С радостью приглашаю вас вместе отметить мой день рождения. Жду вас в отличном настроении!",
        "Давайте проведём тёплый и незабываемый вечер с хорошей музыкой в дружеской атмосфере. Подтвердите участие здесь!",
        "Мой день рождения станет ещё ярче в вашей компании! Буду очень рад видеть каждого из вас.",
      ],
      guestWishTemplates: [
        "С днём рождения! Желаем крепкого здоровья, больших побед и исполнения всех желаний!",
        "С огромным удовольствием приду поздравить и весело отметить твой день!",
        "Пусть этот новый год жизни принесёт только радость, успех и яркие моменты!",
      ],
    },
    birthday_girl: {
      label: "День рождения (Женский)",
      shortLabel: "ДР • Женский",
      titlePlaceholder: "Например: День рождения Мариам",
      locationPlaceholder: "Например: Салон-ресторан Sherep, Ереван",
      descriptionPlaceholder:
        "С любовью приглашаю разделить мой праздничный вечер...",
      dressCodePlaceholder: "Например: Элегантный / Cocktail (по желанию)",
      organizerInviteTemplates: [
        "Дорогие друзья и родные! С огромной радостью приглашаю вас на мой праздничный вечер. Буду счастлива разделить этот день с вами!",
        "Ваше присутствие сделает мой день рождения по-настоящему особенным и тёплым. Пожалуйста, подтвердите участие здесь.",
        "Давайте отметим мой новый год жизни вместе — с улыбками, тёплыми тостами и чудесной музыкой!",
      ],
      guestWishTemplates: [
        "С днём рождения! Пусть каждый твой день будет полон красоты, любви и счастья!",
        "С большой радостью приду поздравить! Жду прекрасного вечера.",
        "Пусть сбудутся все твои светлые мечты, а улыбка никогда не сходит с лица!",
      ],
    },
    baptism: {
      label: "Крестины",
      shortLabel: "Крестины",
      titlePlaceholder: "Например: Крестины маленького Арена",
      locationPlaceholder: "Например: Церковь Св. Саркиса и зал Parvana",
      descriptionPlaceholder:
        "Сердечно приглашаем вас на святой праздник крестин нашего малыша...",
      dressCodePlaceholder: "Например: Светлые торжественные тона (по желанию)",
      scheduleTitles: ["Таинство крещения • Церковь", "Праздничный ужин • Зал"],
      organizerInviteTemplates: [
        "Дорогие родные и друзья! Сердечно приглашаем вас разделить с нами святой и радостный день крестин нашего малыша.",
        "С большой любовью ждём вас на церемонии крещения в церкви и последующем праздничном ужине. Подтвердите участие здесь.",
        "Пусть ваши добрые пожелания станут благословением на всю жизнь нашего ребёнка. Будем счастливы видеть вас рядом!",
      ],
      guestWishTemplates: [
        "Поздравляем со светлым днём крестин! Пусть малыш растёт здоровым, счастливым и под защитой ангела-хранителя!",
        "С большой радостью примем участие в этом священном празднике. Мира и благополучия вашей семье!",
        "Желаем светлого пути, крепкого здоровья и безграничного счастья вашему малышу!",
      ],
    },
    atamhatik: {
      label: "Атамхатик (Первый зубик)",
      shortLabel: "Атамхатик",
      titlePlaceholder: "Например: Атамхатик маленькой Евы",
      locationPlaceholder: "Например: Семейный зал, Ереван",
      descriptionPlaceholder:
        "У нашего малыша появился первый зубик! Приглашаем на тёплый семейный праздник...",
      dressCodePlaceholder: "Например: Свободный праздничный",
      organizerInviteTemplates: [
        "У нашего малыша появился первый зубик! С радостью приглашаем вас на наш тёплый и весёлый праздник атамхатика.",
        "Давайте вместе узнаем, какую профессию выберет наш малыш! Ждём вас всей семьёй.",
        "Будем очень рады видеть вас на первом большом празднике нашего малыша. Подтвердите участие здесь!",
      ],
      guestWishTemplates: [
        "Поздравляем с первым зубиком! Пусть малыш растёт здоровым, умным и счастливым!",
        "С удовольствием придём на праздник и будем болеть за выбор профессии!",
        "Пусть каждый новый шаг вашего малыша приносит дому огромную радость!",
      ],
    },
    army_party: {
      label: "Проводы / Возвращение из армии",
      shortLabel: "Армейский праздник",
      titlePlaceholder: "Например: Проводы Тиграна в армию",
      locationPlaceholder: "Например: Ресторан Florence, Ереван",
      descriptionPlaceholder:
        "Приглашаем родных и друзей вместе отметить этот важный и гордый день...",
      dressCodePlaceholder: "Например: Праздничный",
      organizerInviteTemplates: [
        "Дорогие родные и друзья! Приглашаем вас собраться за одним столом, чтобы вместе отметить этот гордый и важный день нашей семьи.",
        "Ваше присутствие и добрые пожелания очень важны для нас. Ждём вас с теплом и уважением!",
        "Будем рады разделить с вами этот значимый вечер. Пожалуйста, подтвердите участие здесь.",
      ],
      guestWishTemplates: [
        "Лёгкой и мирной службы! Желаем крепкого здоровья, стойкости и благополучного возвращения!",
        "С гордостью и радостью будем присутствовать. Пусть всегда сопутствует удача!",
        "Желаем мирного неба, верных товарищей и только добрых вестей!",
      ],
    },
    personal_other: {
      label: "Другой семейный праздник",
      shortLabel: "Личный праздник",
      titlePlaceholder: "Например: Семейное торжество",
      locationPlaceholder: "Например: Ереван, адрес зала",
      descriptionPlaceholder:
        "От всего сердца приглашаем разделить с нами этот особенный день...",
      dressCodePlaceholder: "Например: Праздничный (по желанию)",
      organizerInviteTemplates: [
        "Дорогие родные и друзья! От всего сердца приглашаем вас разделить с нами этот важный и радостный праздник.",
        "Будем очень рады видеть вас за нашим праздничным столом. Пожалуйста, подтвердите участие здесь.",
        "Ваше присутствие сделает этот вечер по-настоящему тёплым и незабываемым!",
      ],
      guestWishTemplates: [
        "От всей души поздравляем! С огромным удовольствием будем присутствовать.",
        "Желаем вам счастья, тепла и прекрасного праздничного настроения!",
        "Благодарим за приглашение! До скорой встречи!",
      ],
    },
    private_party: {
      label: "Закрытая вечеринка (Private Party)",
      shortLabel: "Private Party",
      titlePlaceholder: "Например: Rooftop Sunset Private Party",
      locationPlaceholder: "Например: Yerevan Rooftop Lounge",
      descriptionPlaceholder:
        "Закрытый вечер с отборной музыкой, коктейлями и особой атмосферой...",
      dressCodePlaceholder: "Например: All Black / Smart Casual",
      organizerInviteTemplates: [
        "Приглашаем на закрытый вечер — качественная музыка, стильная атмосфера и вход строго по персональному QR-пропуску.",
        "Количество мест строго ограничено. Забронируйте место заранее и получите личный QR-билет.",
        "Ждём вас на особом вечере в закрытом кругу. Соблюдение дресс-кода приветствуется!",
      ],
      guestWishTemplates: [
        "Отличная идея! С радостью приду.",
        "Жду крутой музыки и отличного вечера!",
        "Увидимся на вечеринке!",
      ],
    },
    club: {
      label: "Клубное мероприятие (Club)",
      shortLabel: "Club Night",
      titlePlaceholder: "Например: Midnight House & Techno Night",
      locationPlaceholder: "Например: Club Venue, ул. Абовяна, Ереван",
      descriptionPlaceholder:
        "Ночная клубная программа, приглашённые диджеи и фирменный звук...",
      dressCodePlaceholder: "Например: Club Chic / Face Control",
      organizerInviteTemplates: [
        "Приготовьтесь к незабываемой клубной ночи с топовыми диджеями! Быстрый вход на месте по персональному QR-пропуску.",
        "Забронируйте билет заранее, чтобы гарантировать проход и избежать очереди на входе.",
        "Ограниченное число мест, качественный звук и мощная энергия до утра!",
      ],
      guestWishTemplates: [
        "Будет огонь! Уже жду ночи.",
        "Бронирую место — до встречи на танцполе!",
        "Супер-лайнап, обязательно буду!",
      ],
    },
    corporate: {
      label: "Корпоратив",
      shortLabel: "Корпоратив",
      titlePlaceholder: "Например: Новогодний корпоратив команды",
      locationPlaceholder: "Например: Dvin Music Hall, Ереван",
      descriptionPlaceholder:
        "Корпоративный вечер компании: подведение итогов, ужин и развлекательная программа...",
      dressCodePlaceholder: "Например: Business Cocktail",
      organizerInviteTemplates: [
        "Уважаемые коллеги! Приглашаем вас на наш корпоративный вечер. Пожалуйста, подтвердите участие для распределения столов.",
        "Давайте вместе отпразднуем достижения нашей команды в тёплой и торжественной атмосфере!",
        "Ваш персональный QR-пропуск обеспечит быстрый вход и сразу покажет номер вашего стола.",
      ],
      guestWishTemplates: [
        "Спасибо за организацию! С удовольствием приду.",
        "Отличный повод собраться всей командой — до встречи!",
        "Подтверждаю участие, жду прекрасного вечера!",
      ],
    },
    concert_show: {
      label: "Концерт / Шоу",
      shortLabel: "Концерт / Шоу",
      titlePlaceholder: "Например: Джазовый вечер под открытым небом",
      locationPlaceholder: "Например: Зал Арам Хачатурян, Ереван",
      descriptionPlaceholder:
        "Живое исполнение, уникальная программа и незабываемые эмоции...",
      dressCodePlaceholder: "Например: Вечерний / Свободный",
      organizerInviteTemplates: [
        "Приглашаем на живое выступление! Забронируйте билеты онлайн и проходите на вход мгновенно по QR-коду.",
        "Незабываемый вечер живой музыки и ярких впечатлений. Количество мест ограничено.",
        "Будем рады видеть вас на нашем шоу! Сохраните ваш QR-билет после регистрации.",
      ],
      guestWishTemplates: [
        "Очень жду концерта! До встречи в зале.",
        "Спасибо за прекрасную программу!",
        "С удовольствием приду послушать вживую!",
      ],
    },
    event_other: {
      label: "Другое мероприятие",
      shortLabel: "Мероприятие",
      titlePlaceholder: "Например: Вечер вина и керамики",
      locationPlaceholder: "Например: Студия Сарьян 16, Ереван",
      descriptionPlaceholder:
        "Увлекательная встреча, мастер-класс или тематический вечер...",
      dressCodePlaceholder: "Например: Свободный",
      organizerInviteTemplates: [
        "Приглашаем присоединиться к нашему мероприятию! Зарегистрируйтесь за 10 секунд и получите персональный QR-пропуск.",
        "Количество мест ограничено — бронируйте удобное время заранее.",
        "Будем рады видеть вас! Все подробности, адрес и карта доступны прямо на этой странице.",
      ],
      guestWishTemplates: [
        "Очень интересно! С радостью приду.",
        "Спасибо за организацию, до встречи!",
        "Забронировал(а) место, жду начала!",
      ],
    },
  },
  en: {
    wedding: {
      label: "Wedding",
      shortLabel: "Wedding",
      titlePlaceholder: "e.g., Aram & Ani's Wedding",
      locationPlaceholder: "e.g., Dvin Hall, 40 Paronyan St, Yerevan",
      descriptionPlaceholder:
        "Dear family and friends, we warmly invite you to share the happiest day of our lives...",
      dressCodePlaceholder: "e.g., Formal / Black Tie Optional",
      scheduleTitles: ["Ceremony • Church", "Wedding Reception • Hall"],
      organizerInviteTemplates: [
        "Dear family and friends, we warmly invite you to celebrate the happiest day of our lives with us. Your presence is the greatest gift.",
        "With love and joy, we invite you to our wedding celebration! Please RSVP here so we can arrange your table in advance.",
        "Two hearts, one journey. We look forward to celebrating the beginning of our new family together with you!",
      ],
      guestWishTemplates: [
        "Heartfelt congratulations! Wishing you endless love, peace, and bright years ahead!",
        "So happy for you both! We would love to attend and celebrate this wonderful day together.",
        "May your home always be filled with warmth, joy, and laughter. See you soon!",
      ],
    },
    birthday_boy: {
      label: "Birthday (Men / Boy)",
      shortLabel: "Birthday • Him",
      titlePlaceholder: "e.g., David's Birthday Party",
      locationPlaceholder: "e.g., Livingston Restaurant, Yerevan",
      descriptionPlaceholder:
        "Join us to celebrate a memorable birthday evening with friends and family...",
      dressCodePlaceholder: "e.g., Smart Casual (optional)",
      organizerInviteTemplates: [
        "Dear friends and family, I'm excited to invite you to celebrate my birthday together! Bring your best mood.",
        "Let's spend a warm, unforgettable evening with great music and good company. Please confirm your attendance here!",
        "My birthday wouldn't be the same without you! Looking forward to seeing everyone there.",
      ],
      guestWishTemplates: [
        "Happy Birthday! Wishing you great health, big achievements, and endless joy!",
        "Would love to come celebrate your special day with you!",
        "Here's to an amazing new year ahead filled with happiness and success!",
      ],
    },
    birthday_girl: {
      label: "Birthday (Women / Girl)",
      shortLabel: "Birthday • Her",
      titlePlaceholder: "e.g., Mariam's Birthday Celebration",
      locationPlaceholder: "e.g., Sherep Restaurant, Yerevan",
      descriptionPlaceholder:
        "Warmly inviting you to celebrate my special birthday evening...",
      dressCodePlaceholder: "e.g., Cocktail / Elegant (optional)",
      organizerInviteTemplates: [
        "Dear friends and family, I'd love for you to join my birthday celebration! Looking forward to sharing this special evening with you.",
        "Your presence will make my birthday truly special and bright. Please RSVP here.",
        "Let's celebrate another wonderful year together with smiles, toasts, and great music!",
      ],
      guestWishTemplates: [
        "Happy Birthday! Wishing you beauty, love, and happiness every single day!",
        "So excited to celebrate with you! Can't wait for a wonderful evening.",
        "May all your brightest dreams come true. See you at the party!",
      ],
    },
    baptism: {
      label: "Baptism / Christening",
      shortLabel: "Baptism",
      titlePlaceholder: "e.g., Baby Aren's Baptism",
      locationPlaceholder: "e.g., St. Sarkis Church & Parvana Hall",
      descriptionPlaceholder:
        "We warmly invite you to share the blessed day of our child's baptism...",
      dressCodePlaceholder: "e.g., Light Festive Attire (optional)",
      scheduleTitles: ["Baptism Ceremony • Church", "Celebration Dinner • Hall"],
      organizerInviteTemplates: [
        "Dear family and friends, we warmly invite you to share the sacred and joyful day of our little one's baptism.",
        "We look forward to welcoming you at the church ceremony and the celebration dinner afterwards. Please RSVP here.",
        "May your warm wishes bless our child's life path. We would be honored to have you with us!",
      ],
      guestWishTemplates: [
        "Congratulations on this blessed day! Wishing your little one health, joy, and lifelong blessings!",
        "We would be honored to attend this sacred celebration. Wishing peace and joy to your family!",
        "May your child grow up healthy, happy, and surrounded by love!",
      ],
    },
    atamhatik: {
      label: "Atamhatik (First Tooth)",
      shortLabel: "Atamhatik",
      titlePlaceholder: "e.g., Little Eva's Atamhatik",
      locationPlaceholder: "e.g., Family Hall, Yerevan",
      descriptionPlaceholder:
        "Our baby got their very first tooth! Come join our warm family celebration...",
      dressCodePlaceholder: "e.g., Casual Festive",
      organizerInviteTemplates: [
        "Our little one has their first tooth! We warmly invite you to our joyful Atamhatik family celebration.",
        "Come find out which future profession our baby will choose! We're excited to celebrate together.",
        "We'd love to see you at our baby's first big milestone party. Please RSVP here!",
      ],
      guestWishTemplates: [
        "Congratulations on the first tooth! Wishing your little one health, wisdom, and endless smiles!",
        "Can't wait to join and cheer on the profession pick!",
        "May every new milestone bring huge joy to your family!",
      ],
    },
    army_party: {
      label: "Army Send-off / Welcome Home",
      shortLabel: "Army Party",
      titlePlaceholder: "e.g., Tigran's Army Send-off",
      locationPlaceholder: "e.g., Florence Restaurant, Yerevan",
      descriptionPlaceholder:
        "Inviting family and friends to gather and celebrate this proud milestone...",
      dressCodePlaceholder: "e.g., Festive",
      organizerInviteTemplates: [
        "Dear family and friends, we invite you to gather around our table to celebrate this proud and meaningful day.",
        "Your presence and kind wishes mean the world to us. Looking forward to seeing you!",
        "We would be honored to share this special evening with you. Please confirm your attendance here.",
      ],
      guestWishTemplates: [
        "Wishing a safe, peaceful service and a proud return home!",
        "We will gladly be there to support and celebrate with you!",
        "Wishing strength, great comrades, and peaceful skies!",
      ],
    },
    personal_other: {
      label: "Other Family Celebration",
      shortLabel: "Celebration",
      titlePlaceholder: "e.g., Family Celebration",
      locationPlaceholder: "e.g., Venue Address, Yerevan",
      descriptionPlaceholder:
        "Warmly inviting you to celebrate this special occasion with us...",
      dressCodePlaceholder: "e.g., Festive (optional)",
      organizerInviteTemplates: [
        "Dear family and friends, we warmly invite you to share this joyful occasion with us.",
        "We would love to welcome you at our celebration. Please RSVP here.",
        "Your presence will make this evening truly warm and memorable!",
      ],
      guestWishTemplates: [
        "Warmest congratulations! We would love to attend.",
        "Wishing you joy, warmth, and a wonderful celebration!",
        "Thank you for the invitation! See you soon!",
      ],
    },
    private_party: {
      label: "Private Party",
      shortLabel: "Private Party",
      titlePlaceholder: "e.g., Rooftop Sunset Private Party",
      locationPlaceholder: "e.g., Yerevan Rooftop Lounge",
      descriptionPlaceholder:
        "Exclusive private evening with curated music, cocktails, and great atmosphere...",
      dressCodePlaceholder: "e.g., All Black / Smart Casual",
      organizerInviteTemplates: [
        "Join our private evening — curated music, elevated atmosphere, and entry strictly by personal QR pass.",
        "Capacity is strictly limited. Reserve your spot early to receive your personal QR pass.",
        "We look forward to seeing you at this private gathering. Dress code applies!",
      ],
      guestWishTemplates: [
        "Sounds amazing! Count me in.",
        "Looking forward to great music and a fun night!",
        "See you at the party!",
      ],
    },
    club: {
      label: "Club Night",
      shortLabel: "Club Night",
      titlePlaceholder: "e.g., Midnight House & Techno Night",
      locationPlaceholder: "e.g., Club Venue, Abovyan St, Yerevan",
      descriptionPlaceholder:
        "Late-night club lineup, guest DJs, and signature sound...",
      dressCodePlaceholder: "e.g., Club Chic / Face Control",
      organizerInviteTemplates: [
        "Get ready for an unforgettable club night with top DJs! Instant entry with your personal QR pass.",
        "Reserve your ticket in advance to guarantee entry and skip the door line.",
        "Limited capacity, crisp sound, and high energy until sunrise!",
      ],
      guestWishTemplates: [
        "Can't wait for this lineup!",
        "Booked my pass — see you on the dancefloor!",
        "Going to be an epic night!",
      ],
    },
    corporate: {
      label: "Corporate Event",
      shortLabel: "Corporate",
      titlePlaceholder: "e.g., Annual Company Gala",
      locationPlaceholder: "e.g., Dvin Music Hall, Yerevan",
      descriptionPlaceholder:
        "Company celebration evening with dinner, awards, and entertainment...",
      dressCodePlaceholder: "e.g., Business Cocktail",
      organizerInviteTemplates: [
        "Dear colleagues, you are invited to our corporate celebration! Please RSVP so we can assign seating in advance.",
        "Let's celebrate our team's milestones together in a warm and festive setting!",
        "Your personal QR pass ensures fast check-in and shows your assigned table.",
      ],
      guestWishTemplates: [
        "Thanks for organizing! Looking forward to joining.",
        "Great occasion to celebrate with the whole team — see you there!",
        "RSVP confirmed, excited for the evening!",
      ],
    },
    concert_show: {
      label: "Concert / Show",
      shortLabel: "Concert / Show",
      titlePlaceholder: "e.g., Rooftop Jazz Evening",
      locationPlaceholder: "e.g., Aram Khachaturian Concert Hall, Yerevan",
      descriptionPlaceholder:
        "Live performance, special program, and unforgettable atmosphere...",
      dressCodePlaceholder: "e.g., Evening / Smart Casual",
      organizerInviteTemplates: [
        "Join us for an unforgettable live performance! Book online and enter seamlessly with your QR ticket.",
        "An evening of live music and inspiring moments. Seats are limited.",
        "We look forward to welcoming you to our show! Keep your QR pass handy after booking.",
      ],
      guestWishTemplates: [
        "So excited for the concert! See you there.",
        "Thank you for putting together such a great show!",
        "Looking forward to experiencing it live!",
      ],
    },
    event_other: {
      label: "Other Event",
      shortLabel: "Event",
      titlePlaceholder: "e.g., Wine & Pottery Evening",
      locationPlaceholder: "e.g., Saryan Art Studio, Yerevan",
      descriptionPlaceholder:
        "Creative workshop, tasting, meetup, or themed evening...",
      dressCodePlaceholder: "e.g., Casual",
      organizerInviteTemplates: [
        "You're invited to join our upcoming event! Register in 10 seconds and get your personal QR pass.",
        "Spots are limited — reserve your preferred time slot in advance.",
        "Looking forward to welcoming you! All details, location, and maps are right here.",
      ],
      guestWishTemplates: [
        "Looks super interesting! Count me in.",
        "Thanks for hosting, see you soon!",
        "Spot reserved — excited to join!",
      ],
    },
  },
};

export function getLocalizedCategoryConfig(
  category: EventCategory | string | null | undefined,
  fallbackMode: EventMode,
  locale: Locale
): EventCategoryConfig {
  const base = getEventCategoryConfig(category, fallbackMode);
  if (locale === "hy") return base;
  const ov = CATEGORY_OVERRIDES[locale]?.[base.id];
  if (!ov) return base;
  return {
    ...base,
    label: ov.label,
    shortLabel: ov.shortLabel,
    titlePlaceholder: ov.titlePlaceholder,
    locationPlaceholder: ov.locationPlaceholder,
    descriptionPlaceholder: ov.descriptionPlaceholder,
    dressCodePlaceholder: ov.dressCodePlaceholder ?? base.dressCodePlaceholder,
    defaultSchedule: base.defaultSchedule.map((item, idx) => ({
      ...item,
      title: ov.scheduleTitles?.[idx] || item.title,
    })),
    organizerInviteTemplates: ov.organizerInviteTemplates,
    guestWishTemplates: ov.guestWishTemplates,
  };
}

export function getLocalizedCategoriesForMode(
  mode: EventMode,
  locale: Locale
): EventCategoryConfig[] {
  return getCategoriesForMode(mode).map((c) =>
    getLocalizedCategoryConfig(c.id, mode, locale)
  );
}

const THEME_LABELS: Record<
  Exclude<Locale, "hy">,
  Record<EventThemePreset, { name: string; subtitle: string }>
> = {
  ru: {
    classic_aristocratic: {
      name: "Классика / Элегантный",
      subtitle: "Светлый мрамор и благородное золото",
    },
    warm_family: {
      name: "Тёплый / Минимализм",
      subtitle: "Кремовые тона и домашний уют",
    },
    evening_night: {
      name: "Вечерний / Ночной",
      subtitle: "Глубокий обсидиан и золотой акцент",
    },
  },
  en: {
    classic_aristocratic: {
      name: "Classic / Elegant",
      subtitle: "Ivory parchment & burnished gold",
    },
    warm_family: {
      name: "Warm / Minimal",
      subtitle: "Soft champagne & cozy warmth",
    },
    evening_night: {
      name: "Evening / Night",
      subtitle: "Deep obsidian & golden glow",
    },
  },
};

export function getLocalizedThemes(locale: Locale): EventThemeConfig[] {
  if (locale === "hy") return EVENT_THEME_LIST;
  return EVENT_THEME_LIST.map((t) => ({
    ...t,
    name: THEME_LABELS[locale][t.id]?.name || t.name,
    subtitle: THEME_LABELS[locale][t.id]?.subtitle || t.subtitle,
  }));
}
