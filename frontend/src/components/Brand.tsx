type BrandAssetProps = {
  className?: string;
};

export function BrandSymbol({ className = "" }: BrandAssetProps) {
  return <img className={`brand-symbol ${className}`.trim()} src="/brand/document-r.svg" alt="" aria-hidden="true" />;
}

export function BrandWordmark({ className = "" }: BrandAssetProps) {
  return <img className={`brand-wordmark ${className}`.trim()} src="/brand/rizzume-wordmark.svg" alt="" aria-hidden="true" />;
}

export function BrandLockup({ className = "" }: BrandAssetProps) {
  return (
    <span className={`brand-lockup ${className}`.trim()}>
      <BrandSymbol />
      <BrandWordmark />
    </span>
  );
}
