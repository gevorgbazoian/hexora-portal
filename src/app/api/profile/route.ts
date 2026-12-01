import { NextRequest, NextResponse } from "next/server";
import {
  getUserProfileSnapshot,
  updateUserProfileAndPasses,
} from "@/lib/db/repository";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const organizerId = getCurrentOrganizerIdFromRequest(req);
    const profile = await getUserProfileSnapshot({ organizerId });
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Չհաջողվեց բեռնել պրոֆիլը։" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const organizerId = getCurrentOrganizerIdFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const passCodes = Array.isArray(body.passCodes)
      ? body.passCodes.map((x: unknown) => String(x || ""))
      : [];

    const profile = await getUserProfileSnapshot({
      organizerId,
      passCodes,
      lookupContact:
        body.lookupContact !== undefined ? String(body.lookupContact) : "",
      lookupName: body.lookupName !== undefined ? String(body.lookupName) : "",
      lookupOrderCode:
        body.lookupOrderCode !== undefined ? String(body.lookupOrderCode) : "",
    });

    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Չհաջողվեց բեռնել պրոֆիլի տվյալները։" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const organizerId = getCurrentOrganizerIdFromRequest(req);
    const body = await req.json();
    const passCodes = Array.isArray(body.passCodes)
      ? body.passCodes.map((x: unknown) => String(x || ""))
      : [];

    const result = await updateUserProfileAndPasses({
      organizerId,
      passCodes,
      name: body.name !== undefined ? String(body.name) : undefined,
      contact: body.contact !== undefined ? String(body.contact) : undefined,
      new_pin: body.new_pin !== undefined ? String(body.new_pin) : undefined,
      telegram_target:
        body.telegram_target !== undefined
          ? String(body.telegram_target)
          : undefined,
      default_payment_details:
        body.default_payment_details !== undefined
          ? String(body.default_payment_details)
          : undefined,
    });

    const refreshed = await getUserProfileSnapshot({
      organizerId,
      passCodes,
    });

    return NextResponse.json({
      ok: true,
      ...result,
      profile: refreshed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Չհաջողվեց պահպանել փոփոխությունները։";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
