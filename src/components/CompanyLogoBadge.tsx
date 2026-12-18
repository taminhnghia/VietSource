import { useEffect, useState } from 'react';
import { getCompanyLogoUrl, resolveCompanyBrand } from '../lib/companyLogos';

interface CompanyLogoBadgeProps {
  supplierId: string;
  companyName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', { box: string; text: string; imgPad: string }> = {
  xs: { box: 'w-5 h-5 rounded-md', text: 'text-[9px]', imgPad: 'p-0.5' },
  sm: { box: 'w-7 h-7 rounded-lg', text: 'text-[10px]', imgPad: 'p-0.5' },
  md: { box: 'w-11 h-11 rounded-xl', text: 'text-xs', imgPad: 'p-1' },
  lg: { box: 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl', text: 'text-base', imgPad: 'p-1.5' },
};

export function CompanyLogoBadge({
  supplierId,
  companyName,
  size = 'sm',
  className = '',
}: CompanyLogoBadgeProps) {
  const brand = resolveCompanyBrand(supplierId, companyName);
  const logoUrl = getCompanyLogoUrl(brand.domain);
  const [useFallback, setUseFallback] = useState(!logoUrl);

  useEffect(() => {
    setUseFallback(!logoUrl);
  }, [logoUrl]);

  const sz = SIZE_CLASSES[size];

  if (!logoUrl || useFallback) {
    return (
      <div
        title={companyName}
        className={`${sz.box} shrink-0 inline-flex items-center justify-center font-extrabold tracking-tight border border-white/25 shadow-xs select-none relative overflow-hidden ${className}`}
        style={{
          backgroundColor: brand.bgHex,
          color: brand.fgHex,
        }}
        aria-label={`Logo ${companyName}`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px]"
          style={{ backgroundColor: brand.accentHex }}
        />
        <span className={`${sz.text} leading-none`}>{brand.shortMark}</span>
      </div>
    );
  }

  return (
    <div
      title={companyName}
      className={`${sz.box} ${sz.imgPad} shrink-0 inline-flex items-center justify-center bg-white border border-slate-200/90 shadow-xs overflow-hidden ${className}`}
    >
      <img
        src={logoUrl}
        alt={`Logo ${companyName}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={(e) => {
          // Reject tiny generic globe placeholders (<= 16px) so crisp brand emblem displays instead
          if (e.currentTarget.naturalWidth <= 16 && e.currentTarget.naturalHeight <= 16) {
            setUseFallback(true);
          }
        }}
        onError={() => setUseFallback(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}
