import { useEffect, useMemo, useState } from 'react';
import type { TVThemePalette } from '../../data/themes';
import type { IslamicEventsSettings } from '../../types/mosque';
import { calculateEventCountdown } from '../../utils/islamicEvents';

interface IslamicCountdownCardProps {
  settings: IslamicEventsSettings;
  now: Date;
  timezoneOffsetHours: number;
  theme: TVThemePalette;
}

export function IslamicCountdownCard({
  settings,
  now,
  timezoneOffsetHours,
  theme,
}: IslamicCountdownCardProps) {
  const activeEvents = useMemo(
    () => settings.items.filter((item) => item.active && item.title.trim().length > 0),
    [settings.items]
  );

  const [eventIdx, setEventIdx] = useState(0);
  const rotateSec = Math.max(4, settings.rotateSeconds || 8);

  useEffect(() => {
    if (!settings.enabled || activeEvents.length <= 1) return;
    const timer = window.setInterval(() => {
      setEventIdx((prev) => (prev + 1) % activeEvents.length);
    }, rotateSec * 1000);
    return () => window.clearInterval(timer);
  }, [settings.enabled, activeEvents.length, rotateSec]);

  if (!settings.enabled || activeEvents.length === 0) return null;

  const safeIdx = eventIdx % activeEvents.length;
  const activeEvent = activeEvents[safeIdx];
  const countdown = calculateEventCountdown(activeEvent, now, timezoneOffsetHours);

  const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

  return (
    <div
      className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl px-5 py-5 text-center shadow-lg"
      style={{ background: theme.countdownCardBg }}
      aria-label={`Hitung mundur menuju ${countdown.title}`}
      data-testid="islamic-event-countdown"
    >
      {/* Garis aksen halus di atas kartu */}
      <div
        aria-hidden="true"
        className="mb-3 h-px w-16 opacity-60"
        style={{ backgroundColor: '#7DD3FC' }}
      />

      <h3 className="text-xl font-bold leading-tight text-white lg:text-[22px]">
        {countdown.title}
      </h3>
      {countdown.subtitle && (
        <p className="mt-1 text-xs font-medium text-sky-200/80">
          {countdown.subtitle}
        </p>
      )}

      <div className="mt-5 grid w-full grid-cols-4 gap-2">
        {[
          { value: String(countdown.days), label: 'Hari' },
          { value: pad2(countdown.hours), label: 'Jam' },
          { value: pad2(countdown.minutes), label: 'Menit' },
          { value: pad2(countdown.seconds), label: 'Detik' },
        ].map((unit) => (
          <div key={unit.label} className="flex flex-col items-center">
            <span className="text-2xl font-bold leading-none text-white tabular-nums lg:text-[28px]">
              {unit.value}
            </span>
            <span className="mt-1.5 text-[11px] font-medium text-slate-300">
              {unit.label}
            </span>
          </div>
        ))}
      </div>

      {/* Indikator dot tipis bila ada lebih dari 1 hari besar */}
      {activeEvents.length > 1 && (
        <div className="mt-4 flex items-center gap-1.5">
          {activeEvents.map((ev, i) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setEventIdx(i)}
              aria-label={`Tampilkan hitung mundur ${ev.title}`}
              className="h-1 rounded-full transition-all duration-300"
              style={{
                width: i === safeIdx ? '20px' : '6px',
                backgroundColor: i === safeIdx ? '#38BDF8' : 'rgba(255,255,255,0.28)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
