import { NextRequest, NextResponse } from "next/server";
import { updateOrganizerProfile } from "@/lib/db/repository";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const organizerId = getCurrentOrganizerIdFromRequest(req);
  if (!organizerId) {
    return NextResponse.json(
      { error: "Խնդրում ենք մուտք գործել Ձեր կազմակերպչի կաբինետ։" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const updated = await updateOrganizerProfile(organizerId, {
      default_payment_details:
        body.default_payment_details !== undefined
          ? String(body.default_payment_details)
          : undefined,
      telegram_target:
        body.telegram_target !== undefined
          ? String(body.telegram_target)
          : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Կազմակերպչի պրոֆիլը չի գտնվել։" },
        { status: 404 }
      );
    }

    return NextResponse.json({ organizer: updated });
  } catch {
    return NextResponse.json(
      { error: "Չհաջողվեց պահպանել կարգավորումները։" },
      { status: 500 }
    );
  }
}
