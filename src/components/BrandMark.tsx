import Link from "next/link";

export function BrandMark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3.5 group">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DBA354]/45 bg-[#121520] shadow-[inset_0_1px_0_rgba(243,209,146,0.2)] transition-all duration-200 group-hover:scale-[1.04] group-hover:border-[#F3D192]/70 sm:h-11 sm:w-11"
        aria-hidden="true"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2.4L20.2 7.1V16.9L12 21.6L3.8 16.9V7.1L12 2.4Z"
            stroke="#E8BA6B"
            strokeWidth="1.65"
          />
          <path
            d="M12 6.8L16.3 9.25V14.75L12 17.2L7.7 14.75V9.25L12 6.8Z"
            fill="url(#hexoraGoldGrad)"
          />
          <defs>
            <linearGradient
              id="hexoraGoldGrad"
              x1="7.7"
              y1="6.8"
              x2="16.3"
              y2="17.2"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#F5D69B" />
              <stop offset="0.55" stopColor="#DBA354" />
              <stop offset="1" stopColor="#AE7425" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="whitespace-nowrap text-[16px] font-bold tracking-[0.04em] text-[#F5F2EB] sm:text-[19px]">
          HEXORA <span className="text-[#E6B768]">PORTAL</span>
        </span>
        <span className="whitespace-nowrap text-[10.5px] font-medium text-[#98A0B3] sm:text-[12.5px]">
          Թվային հրավեր և անցագիր
        </span>
      </span>
    </Link>
  );
}
