import { NextRequest, NextResponse } from "next/server";
import { listAdminUsers } from "@/lib/db/repository";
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
