import { NextRequest, NextResponse } from "next/server";
import {
  adminDeleteUser,
  adminUpdateUser,
  listAdminUsers,
} from "@/lib/db/repository";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։" },
      { status: 401 }
    );
  }

  try {
    const users = await listAdminUsers();
    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Չհաջողվեց բեռնել օգտատերերի ցանկը։" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const userId = String(body?.userId || "").trim();
    const role = body?.role === "organizer" ? "organizer" : "guest";
    if (!userId) {
      return NextResponse.json(
        { error: "Օգտատիրոջ նույնականացուցիչը բացակայում է։" },
        { status: 400 }
      );
    }

    await adminUpdateUser({
      userId,
      role,
      bookingIds: Array.isArray(body?.bookingIds)
        ? body.bookingIds.map((x: unknown) => String(x || ""))
        : undefined,
      name: body?.name !== undefined ? String(body.name) : undefined,
      contact: body?.contact !== undefined ? String(body.contact) : undefined,
      telegram_target:
        body?.telegram_target !== undefined
          ? String(body.telegram_target)
          : undefined,
      new_pin: body?.new_pin !== undefined ? String(body.new_pin) : undefined,
    });

    const users = await listAdminUsers();
    return NextResponse.json({ ok: true, users });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Չհաջողվեց թարմացնել օգտատիրոջ տվյալները։";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return NextResponse.json(
      { error: "Մուտքը պաշտպանված է։ Խնդրում ենք մուտք գործել վահանակ։" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const userId = String(body?.userId || "").trim();
    const role = body?.role === "organizer" ? "organizer" : "guest";
    if (!userId) {
      return NextResponse.json(
        { error: "Օգտատիրոջ նույնականացուցիչը բացակայում է։" },
        { status: 400 }
      );
    }

    await adminDeleteUser({
      userId,
      role,
      bookingIds: Array.isArray(body?.bookingIds)
        ? body.bookingIds.map((x: unknown) => String(x || ""))
        : undefined,
      deleteEvents: Boolean(body?.deleteEvents),
    });

    const users = await listAdminUsers();
    return NextResponse.json({ ok: true, users });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Չհաջողվեց ջնջել օգտատիրոջը։";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
