export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#0e3b2e" />
      <path
        d="M8 7v18M8 16.2l8-9.2M8 16.2 16.4 25"
        stroke="#f7f3ea"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M21.5 11.2 27 14.4v6.4l-5.5 3.2-5.5-3.2v-6.4z"
        fill="#a8813f"
        opacity="0.92"
      />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo />
      <span className="leading-none">
        <span className="block font-display text-[19px] font-semibold tracking-tight text-forest">
          Krishna Estates
        </span>
        {!compact && (
          <span className="mt-1 block font-mono text-[9.5px] uppercase tracking-[0.22em] text-ink-faint">
            Plot intelligence
          </span>
        )}
      </span>
    </span>
  );
}
