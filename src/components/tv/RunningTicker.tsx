import { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { TVThemePalette } from '../../data/themes';
import type { TickerItem, TickerSpeed } from '../../types/mosque';

interface RunningTickerProps {
  items: TickerItem[];
  speed: TickerSpeed;
  theme: TVThemePalette;
  brandLabel?: string;
}

const SPEED_SECONDS: Record<TickerSpeed, number> = {
  slow: 52,
  medium: 34,
  fast: 22,
};

export function RunningTicker({ items, speed, theme, brandLabel }: RunningTickerProps) {
  const { displayItems, isUrgent } = useMemo(() => {
    const active = items.filter((t) => t.active && t.text.trim().length > 0);
    const urgent = active.filter((t) => t.priority === 'urgent');
    if (urgent.length > 0) {
      return { displayItems: urgent, isUrgent: true };
    }
    return { displayItems: active, isUrgent: false };
  }, [items]);

  if (displayItems.length === 0) return null;

  const durationSec = SPEED_SECONDS[speed] ?? 34;
  const textColor = isUrgent ? '#FEF3C7' : theme.isLight ? '#0F172A' : theme.textPrimary;

  const renderTrack = (copyKey: string) => (
    <div key={copyKey} className="flex shrink-0 items-center">
      {displayItems.map((item) => (
        <span
          key={`${copyKey}-${item.id}`}
          className="inline-flex items-center whitespace-nowrap pr-10 text-base font-medium lg:text-lg"
          style={{ color: textColor }}
        >
          {isUrgent ? (
            <AlertTriangle
              className="mr-3 h-5 w-5 shrink-0 text-amber-300"
              aria-hidden="true"
            />
          ) : (
            <span
              aria-hidden="true"
              className="mr-3 inline-block h-3 w-3 shrink-0 rounded-full border-2"
              style={{ borderColor: theme.accent }}
            />
          )}
          <span>{item.text}</span>
          <span
            aria-hidden="true"
            className="ml-10 inline-block h-1.5 w-1.5 rotate-45 opacity-40"
            style={{ backgroundColor: isUrgent ? '#FBBF24' : theme.accent }}
          />
        </span>
      ))}
    </div>
  );

  return (
    <footer
      aria-label="Informasi Berjalan"
      className="relative z-20 flex h-12 shrink-0 items-center overflow-hidden border-t lg:h-13"
      style={{
        backgroundColor: isUrgent ? '#78350F' : theme.tickerBg,
        borderColor: isUrgent ? '#F59E0B' : theme.surfaceBorder,
      }}
    >
      {brandLabel && (
        <div
          className="relative z-10 flex h-full shrink-0 items-center border-r px-5 text-sm font-bold tracking-tight lg:px-6 lg:text-[15px]"
          style={{
            backgroundColor: isUrgent ? '#451A03' : theme.tickerBg,
            borderColor: isUrgent ? '#F59E0B' : theme.surfaceBorder,
            color: isUrgent ? '#FDE68A' : theme.accent,
          }}
        >
          <span className="whitespace-nowrap">{brandLabel}</span>
        </div>
      )}

      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div
          className="animate-marquee flex items-center"
          style={{ animationDuration: `${durationSec}s` }}
        >
          {renderTrack('track-a')}
          {renderTrack('track-b')}
        </div>
      </div>
    </footer>
  );
}
