type BrandAssetProps = {
  className?: string;
  inverse?: boolean;
};

export function BrandSymbol({ className = "", inverse = false }: BrandAssetProps) {
  return (
    <svg
      className={`brand-symbol ${className}`.trim()}
      viewBox="0 0 42 46"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7 3.5h19l9 9V42.5H7a3 3 0 0 1-3-3v-33a3 3 0 0 1 3-3Z"
        fill={inverse ? "#142B50" : "#FFFFFF"}
        stroke={inverse ? "#DCEBFA" : "#0B1730"}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M26 4v8a1 1 0 0 0 1 1h8" stroke={inverse ? "#245A96" : "#245A96"} strokeWidth="2" />
      <path d="M13 14v20m0-20h7.5a5 5 0 0 1 0 10H13m4 0 8 10" stroke={inverse ? "#FFFFFF" : "#0B1730"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 38c8-8 20-12 32-9" stroke="#245A96" strokeWidth="3" strokeLinecap="round" />
      <circle cx="36" cy="7" r="3" fill="#245A96" />
    </svg>
  );
}

export function BrandWordmark({ className = "", inverse = false }: BrandAssetProps) {
  return <span className={`brand-wordmark ${inverse ? "is-inverse" : ""} ${className}`.trim()}>Rizzumé</span>;
}

export function BrandLockup({ className = "", inverse = false }: BrandAssetProps) {
  return (
    <span className={`brand-lockup ${className}`.trim()}>
      <BrandSymbol inverse={inverse} />
      <BrandWordmark inverse={inverse} />
    </span>
  );
}
