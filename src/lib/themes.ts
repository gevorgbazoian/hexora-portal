import { EventThemePreset } from "@/types/portal";

export interface EventThemeConfig {
  id: EventThemePreset;
  name: string;
  subtitle: string;
  swatchBg: string;
  swatchAccent: string;
  swatchText: string;
  isDark: boolean;
  // Tailwind class sets — բոլոր 3 ոճերը միասնական մուգ օբսիդիանային ապակե ոճով են և «5–90 տարեկան» բարձր ընթեռնելիությամբ
  pageBg: string;
  cardClass: string;
  topBarGradient: string;
  badgeClass: string;
  headingText: string;
  bodyText: string;
  mutedText: string;
  accentText: string;
  innerBox: string;
  dividerClass: string;
  iconBox: string;
  inputClass: string;
  secondaryBtn: string;
  mapPrimaryBtn: string;
  mapSecondaryBtn: string;
  slotIdleBtn: string;
  // OpenGraph image hex colors
  ogBg: string;
  ogCardBg: string;
  ogBorder: string;
  ogInk: string;
  ogMuted: string;
  ogAccent: string;
}

export const EVENT_THEME_LIST: EventThemeConfig[] = [
  {
    id: "classic_aristocratic",
    name: "Դասական Արիստոկրատական",
    subtitle: "Խորը օբսիդիան + ազնիվ ոսկեգույն շեշտ՝ հարսանիքների և մեծ տոների համար",
    swatchBg: "#11141E",
    swatchAccent: "#DBA354",
    swatchText: "#FAF6EE",
    isDark: true,
    pageBg: "bg-[#08090D]",
    cardClass:
      "obsidian-glass text-[#FAF6EE]",
    topBarGradient: "from-transparent via-[#E8BA6B] to-transparent",
    badgeClass:
      "border border-[#DBA354]/40 bg-[#DBA354]/12 text-[#F1CD8B]",
    headingText: "text-[#FAF6EE]",
    bodyText: "text-[#C5CBD8]",
    mutedText: "text-[#949CB0]",
    accentText: "text-[#ECC074]",
    innerBox: "border border-white/[0.08] bg-[#0B0D14]/82",
    dividerClass: "border-[#DBA354]/22",
    iconBox: "border border-[#DBA354]/30 bg-[#DBA354]/12 text-[#ECC074]",
    inputClass:
      "border-white/[0.14] bg-[#090B11]/90 text-[#FAF6EE] placeholder:text-[#6F778B] focus:border-[#E8BA6B]",
    secondaryBtn:
      "border-white/[0.14] bg-[#0B0E16]/85 text-[#E8EAF0] hover:border-[#DBA354]/60 hover:bg-white/[0.04]",
    mapPrimaryBtn:
      "border border-[#DBA354]/45 bg-[#DBA354]/12 text-[#F5D69B] hover:border-[#E8BA6B] hover:bg-[#DBA354]/20",
    mapSecondaryBtn:
      "border border-white/[0.14] bg-[#0B0E16]/85 text-[#D8DCE6] hover:border-[#DBA354]/50 hover:text-[#FAF6EE]",
    slotIdleBtn:
      "border-white/[0.14] bg-[#0B0E16]/85 text-[#FAF6EE] hover:border-[#DBA354]/60 hover:bg-white/[0.04]",
    ogBg: "#08090D",
    ogCardBg: "#11141E",
    ogBorder: "#DBA354",
    ogInk: "#FAF6EE",
    ogMuted: "#B8BECB",
    ogAccent: "#ECC074",
  },
  {
    id: "warm_family",
    name: "Ջերմ Ընտանեկան",
    subtitle: "Տաք բրոնզե օբսիդիան + մեղրագույն ոսկի՝ կնունքի և ատամհատիկի համար",
    swatchBg: "#1B150F",
    swatchAccent: "#E2B264",
    swatchText: "#FDF8F0",
    isDark: true,
    pageBg: "bg-[#0D0A08]",
    cardClass:
      "bg-gradient-to-b from-[#1B150F]/95 to-[#120E0A]/98 text-[#FDF8F0] border border-[#E2B264]/30 shadow-[0_28px_72px_-24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(245,214,155,0.14)] backdrop-blur-xl",
    topBarGradient: "from-transparent via-[#F0C87C] to-transparent",
    badgeClass:
      "border border-[#E2B264]/45 bg-[#E2B264]/14 text-[#F5D69B]",
    headingText: "text-[#FDF8F0]",
    bodyText: "text-[#D4C7B5]",
    mutedText: "text-[#A79884]",
    accentText: "text-[#F0C87C]",
    innerBox: "border border-[#E2B264]/18 bg-[#120E0A]/82",
    dividerClass: "border-[#E2B264]/24",
    iconBox: "border border-[#E2B264]/32 bg-[#E2B264]/14 text-[#F0C87C]",
    inputClass:
      "border-[#E2B264]/22 bg-[#0F0C09]/92 text-[#FDF8F0] placeholder:text-[#847563] focus:border-[#F0C87C]",
    secondaryBtn:
      "border-[#E2B264]/22 bg-[#14100C]/85 text-[#EDE4D8] hover:border-[#E2B264]/60 hover:bg-[#E2B264]/10",
    mapPrimaryBtn:
      "border border-[#E2B264]/50 bg-[#E2B264]/14 text-[#F5D69B] hover:border-[#F0C87C] hover:bg-[#E2B264]/22",
    mapSecondaryBtn:
      "border border-[#E2B264]/22 bg-[#14100C]/85 text-[#DDD2C3] hover:border-[#E2B264]/55 hover:text-[#FDF8F0]",
    slotIdleBtn:
      "border-[#E2B264]/22 bg-[#14100C]/85 text-[#FDF8F0] hover:border-[#E2B264]/65 hover:bg-[#E2B264]/10",
    ogBg: "#0D0A08",
    ogCardBg: "#1A140E",
    ogBorder: "#E2B264",
    ogInk: "#FDF8F0",
    ogMuted: "#CFC2B0",
    ogAccent: "#F0C87C",
  },
  {
    id: "evening_night",
    name: "Երեկոյան Գիշերային",
    subtitle: "Խորը գրաֆիտ + նուրբ շամպայն՝ փակ երեկոների ու ծնունդների համար",
    swatchBg: "#121623",
    swatchAccent: "#E5C896",
    swatchText: "#F8F6F1",
    isDark: true,
    pageBg: "bg-[#07090F]",
    cardClass:
      "bg-gradient-to-b from-[#131826]/95 to-[#0D101B]/98 text-[#F8F6F1] border border-[#E5C896]/26 shadow-[0_28px_72px_-24px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(229,200,150,0.12)] backdrop-blur-xl",
    topBarGradient: "from-transparent via-[#E5C896] to-transparent",
    badgeClass:
      "border border-[#E5C896]/40 bg-[#E5C896]/12 text-[#EBD4AC]",
    headingText: "text-[#F8F6F1]",
    bodyText: "text-[#C6CCD9]",
    mutedText: "text-[#9098AD]",
    accentText: "text-[#E5C896]",
    innerBox: "border border-[#E5C896]/16 bg-[#0B0E17]/82",
    dividerClass: "border-[#E5C896]/22",
    iconBox: "border border-[#E5C896]/28 bg-[#E5C896]/12 text-[#E5C896]",
    inputClass:
      "border-white/[0.15] bg-[#090C14]/92 text-[#F8F6F1] placeholder:text-[#6E778C] focus:border-[#E5C896]",
    secondaryBtn:
      "border-white/[0.15] bg-[#0D111C]/85 text-[#E5E8F0] hover:border-[#E5C896]/60 hover:bg-white/[0.04]",
    mapPrimaryBtn:
      "border border-[#E5C896]/45 bg-[#E5C896]/12 text-[#EBD4AC] hover:border-[#E5C896] hover:bg-[#E5C896]/20",
    mapSecondaryBtn:
      "border border-white/[0.15] bg-[#0D111C]/85 text-[#D5DAE6] hover:border-[#E5C896]/55 hover:text-[#F8F6F1]",
    slotIdleBtn:
      "border-white/[0.15] bg-[#0D111C]/85 text-[#F8F6F1] hover:border-[#E5C896]/60 hover:bg-white/[0.04]",
    ogBg: "#07090F",
    ogCardBg: "#131826",
    ogBorder: "#E5C896",
    ogInk: "#F8F6F1",
    ogMuted: "#B8BFCE",
    ogAccent: "#E5C896",
  },
];

export function getEventTheme(
  preset?: EventThemePreset | string | null
): EventThemeConfig {
  return (
    EVENT_THEME_LIST.find((t) => t.id === preset) ?? EVENT_THEME_LIST[0]
  );
}
