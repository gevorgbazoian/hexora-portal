import { NextRequest, NextResponse } from "next/server";
import {
  getEventWorkspaceByManageToken,
  listOrganizerEvents,
  verifyAndCheckInPass,
} from "@/lib/db/repository";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { getCurrentOrganizerIdFromRequest } from "@/lib/organizer-auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawCode = String(body.code || "");
    const requestedEventId = body.event_id ? String(body.event_id) : undefined;
    const manageToken = body.manage_token
      ? String(body.manage_token)
      : undefined;

    // 1. Գաղտնի կառավարման հղումով (/manage/[token])՝ սկաները կապված է ՄԻԱՅՆ այդ միջոցառման հետ
    if (manageToken) {
      const workspace = await getEventWorkspaceByManageToken(manageToken);
      if (!workspace) {
        return NextResponse.json(
          { status: "not_found", message: "Կառավարման հղումն անվավեր է։" },
          { status: 401 }
        );
      }
      const result = await verifyAndCheckInPass(rawCode, [workspace.event.id]);
      return NextResponse.json(result);
    }

    // 2. Super Admin (/admin)՝ կարող է ստուգել բոլոր միջոցառումները (կամ ընտրվածը)
    if (isAdminRequestAuthenticated(req)) {
      const allowed = requestedEventId ? [requestedEventId] : undefined;
      const result = await verifyAndCheckInPass(rawCode, allowed);
      return NextResponse.json(result);
    }

    // 3. Կազմակերպչի անձնական կաբինետ (/organizer)՝ ՄԻԱՅՆ իր միջոցառումների համար
    const organizerId = getCurrentOrganizerIdFromRequest(req);
    if (organizerId) {
      const orgEvents = await listOrganizerEvents(organizerId);
      const ownedIds = orgEvents.map((e) => e.id);
      if (ownedIds.length === 0) {
        return NextResponse.json({
          status: "rejected",
          message: "Դուք դեռ չունեք ստեղծված միջոցառում։",
        });
      }
      const allowedIds = requestedEventId
        ? ownedIds.filter((id) => id === requestedEventId)
        : ownedIds;
      const result = await verifyAndCheckInPass(rawCode, allowedIds);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      {
        status: "not_found",
        message: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել կաբինետ։",
      },
      { status: 401 }
    );
  } catch (error) {
    console.error("POST /api/passes/checkin error:", error);
    return NextResponse.json(
      {
        status: "not_found",
        message: "Սխալ սկանավորման ընթացքում։ Փորձեք կրկին։",
      },
      { status: 500 }
    );
  }
}
