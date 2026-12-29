interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-xs"
      >
        <defs>
          <linearGradient id="tk-navy" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F2D6B" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>
          <linearGradient id="tk-coral" x1="8" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#EB2026" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#tk-navy)" />
        {/* Stylized 'T' horizon + flight arc */}
        <path
          d="M10 13H30M20 13V30"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M10 24C16 20 23 19 32 14.5"
          stroke="url(#tk-coral)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Stylistic flight/pin arrow tip */}
        <path
          d="M27.6 11.8L33 14.1L29.6 19.1"
          stroke="#FB923C"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="10" cy="13" r="2.2" fill="#F97316" />
      </svg>

      {!compact && (
        <span className="inline-flex items-baseline whitespace-nowrap">
          <span className="text-[21px] font-extrabold tracking-tight text-slate-900">
            Takeaway
          </span>
        </span>
      )}
    </span>
  );
}
