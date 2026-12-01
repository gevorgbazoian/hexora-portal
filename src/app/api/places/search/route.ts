import { NextRequest, NextResponse } from "next/server";
import { filterLocalVenues } from "@/lib/armenia-venues";

export const dynamic = "force-dynamic";

interface NominatimItem {
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
  type?: string;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const localMatches = filterLocalVenues(q).map((v) => ({
    label: v.fullLabel,
    sublabel: `${v.category} • ${v.city}`,
    mapUrl: v.mapUrl,
    source: "curated" as const,
  }));

  if (q.length < 3) {
    return NextResponse.json({ results: localMatches });
  }

  // Կենդանի հասցեների որոնում OpenStreetMap Nominatim-ով (Հայաստան առաջնահերթությամբ)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=am&accept-language=hy,en&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "HexoraPortal/2.0 (https://hexora.am)",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({ results: localMatches });
    }

    const items = (await res.json()) as NominatimItem[];
    const seen = new Set(localMatches.map((m) => m.label.toLowerCase()));
    const remoteMatches = (Array.isArray(items) ? items : [])
      .map((item) => {
        const display = String(item.display_name || "").trim();
        if (!display) return null;
        // Կարճացնում ենք չափազանց երկար OpenStreetMap տողը՝ պահելով առաջին 3 կարևոր մասերը
        const shortLabel = display
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 3)
          .join(", ");
        const mapUrl =
          item.lat && item.lon
            ? `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lon}`
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shortLabel)}`;
        return {
          label: shortLabel,
          sublabel: display,
          mapUrl,
          source: "map" as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .filter((x) => {
        const key = x.label.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    return NextResponse.json({
      results: [...localMatches, ...remoteMatches].slice(0, 8),
    });
  } catch {
    // Ցանցի կամ timeout-ի դեպքում միշտ վերադարձնում ենք տեղական հայկական բազայի արդյունքները
    return NextResponse.json({ results: localMatches });
  }
}
