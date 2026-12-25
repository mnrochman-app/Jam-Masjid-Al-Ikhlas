import { useState } from 'react';

interface MosqueLogoProps {
  logoUrl: string;
  mosqueName: string;
  accentColor: string;
  sizeClass?: string;
}

export function MosqueLogo({
  logoUrl,
  mosqueName,
  accentColor,
  sizeClass = 'h-12 w-12',
}: MosqueLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(logoUrl.trim()) && failedUrl !== logoUrl;

  if (showImage) {
    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden rounded-xl border border-emerald-900/25 bg-[#144935] shadow-sm`}
      >
        <img
          src={logoUrl}
          alt={`Logo ${mosqueName}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center rounded-xl border`}
      style={{
        borderColor: `${accentColor}55`,
        background: `linear-gradient(145deg, ${accentColor}22, ${accentColor}08)`,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="h-[70%] w-[70%]" fill="none">
        {/* Kubah utama & sabit tipis */}
        <path
          d="M24 9c-1.8 1.2-2.6 2.8-2.6 4.2 0 1.4.8 2.6 2.1 3.1-2.5.4-4.5-1.2-4.5-3.6 0-2.5 2.1-4.3 5-3.7Z"
          fill={accentColor}
        />
        <path
          d="M24 16v3"
          stroke={accentColor}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M11 32c0-7.4 6.2-11.2 13-13 6.8 1.8 13 5.6 13 13v6H11v-6Z"
          stroke={accentColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M19 38v-5.5c0-2.6 2.2-4.5 5-4.5s5 1.9 5 4.5V38"
          stroke={accentColor}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M7 38h34"
          stroke={accentColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
