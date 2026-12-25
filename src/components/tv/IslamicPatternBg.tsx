interface IslamicPatternBgProps {
  strokeColor: string;
}

/**
 * Pola geometris bintang Islami 8-sudut tipis berbasis SVG.
 * Ringan di GPU STB/Android TV dan menjaga estetika tenang.
 */
export function IslamicPatternBg({ strokeColor }: IslamicPatternBgProps) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="mosque-geo-pattern"
          width="96"
          height="96"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M48 8 L60 36 L88 48 L60 60 L48 88 L36 60 L8 48 L36 36 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1"
          />
          <rect
            x="24"
            y="24"
            width="48"
            height="48"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.7"
          />
          <rect
            x="24"
            y="24"
            width="48"
            height="48"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.7"
            transform="rotate(45 48 48)"
          />
          <circle
            cx="48"
            cy="48"
            r="6"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#mosque-geo-pattern)" />
    </svg>
  );
}
