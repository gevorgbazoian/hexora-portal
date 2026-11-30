import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { HexoraSignatureBar } from "@/components/SiteFooter";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0B0D13] px-4 py-12 flex flex-col items-center justify-center text-center">
      <BrandMark />
      <div className="mt-8 max-w-md rounded-3xl border border-white/10 bg-[#121622] p-8">
        <p className="text-[36px] font-extrabold text-[#E89B54]">404</p>
        <h1 className="font-serif-armenian mt-2 text-[26px] font-bold text-white">
          Էջը չի գտնվել
        </h1>
        <p className="mt-3 text-[17px] text-slate-300">
          Հնարավոր է հղումը սխալ է կամ հրավիրատոմսը հեռացվել է կազմակերպչի
          կողմից։
        </p>
        <Link
          href="/"
          className="btn-brand mt-6 inline-flex w-full items-center justify-center px-6"
        >
          Վերադառնալ գլխավոր էջ
        </Link>
      </div>
      <div className="mt-8 w-full max-w-md">
        <HexoraSignatureBar compact />
      </div>
    </div>
  );
}
