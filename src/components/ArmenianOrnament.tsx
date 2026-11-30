export function ArmenianOrnament({
  color = "#E89B54",
  className = "",
}: {
  color?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center gap-3 ${className}`}
      aria-hidden="true"
    >
      <span
        className="h-[1px] flex-1 max-w-[110px] opacity-45"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${color} 100%)`,
        }}
      />
      <svg
        width="34"
        height="18"
        viewBox="0 0 34 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        {/* Մինիմալիստական հայկական երկրաչափական զարդանախշ */}
        <path
          d="M17 1.5L23.5 9L17 16.5L10.5 9L17 1.5Z"
          stroke={color}
          strokeWidth="1.4"
        />
        <path
          d="M17 5L20.5 9L17 13L13.5 9L17 5Z"
          fill={color}
          fillOpacity="0.3"
          stroke={color}
          strokeWidth="1.1"
        />
        <path
          d="M2 9H8.5M25.5 9H32"
          stroke={color}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="6" cy="9" r="1.4" fill={color} />
        <circle cx="28" cy="9" r="1.4" fill={color} />
      </svg>
      <span
        className="h-[1px] flex-1 max-w-[110px] opacity-45"
        style={{
          background: `linear-gradient(90deg, ${color} 0%, transparent 100%)`,
        }}
      />
    </div>
  );
}
