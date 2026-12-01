import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OrganizerRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string }>;
}) {
  const sp = await searchParams;
  const create = sp?.create?.trim();
  if (create) {
    redirect(`/profile?create=${encodeURIComponent(create)}`);
  }
  redirect("/profile");
}
