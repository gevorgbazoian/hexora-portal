import { notFound } from "next/navigation";
import { getPublicPassByCode } from "@/lib/db/repository";
import { PassCardClient } from "@/components/PassCardClient";

export const dynamic = "force-dynamic";

export default async function PersonalPassPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ single?: string }>;
}) {
  const [{ code }, { single }] = await Promise.all([params, searchParams]);
  const pass = await getPublicPassByCode(code);

  if (!pass) {
    notFound();
  }

  const singleOnly = single === "1";
  const initialPass = singleOnly
    ? {
        ...pass,
        sibling_passes: pass.sibling_passes.filter(
          (p) => p.pass_code === pass.pass_code
        ),
      }
    : pass;

  return <PassCardClient initialPass={initialPass} singleOnly={singleOnly} />;
}
