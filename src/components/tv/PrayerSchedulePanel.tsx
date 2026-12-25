import type { TVThemePalette } from '../../data/themes';
import type {
  CalculatedPrayerTime,
  FridayOfficers,
  ResolvedDisplayState,
} from '../../types/mosque';

interface PrayerSchedulePanelProps {
  schedule: CalculatedPrayerTime[];
  resolvedState: ResolvedDisplayState;
  theme: TVThemePalette;
  layout: 'side-panel' | 'bottom-bar';
  isFriday: boolean;
  fridayOfficers: FridayOfficers;
}

export function PrayerSchedulePanel({
  schedule,
  resolvedState,
  theme,
  layout,
  isFriday,
  fridayOfficers,
}: PrayerSchedulePanelProps) {
  const isPreAdzan = resolvedState.mode === 'pre-adzan';

  if (layout === 'bottom-bar') {
    return (
      <section
        aria-label="Jadwal Waktu Sholat"
        className="relative z-10 border-t px-4 py-2.5 lg:px-6 lg:py-3"
        style={{
          backgroundColor: theme.surfaceStrong,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="grid grid-cols-4 gap-2 lg:grid-cols-8 lg:gap-2.5">
          {schedule.map((item) => {
            const isNext = item.key === resolvedState.nextPrayer.key;
            const inactiveBg = theme.isLight
              ? 'rgba(255, 255, 255, 0.85)'
              : 'rgba(255,255,255,0.025)';
            const inactiveBorder = theme.isLight
              ? 'rgba(13, 138, 126, 0.16)'
              : 'rgba(255,255,255,0.08)';
            return (
              <div
                key={item.key}
                className={`flex flex-col items-center justify-center rounded-xl border px-2.5 py-2 transition-colors duration-300 lg:py-2.5 ${
                  isNext ? 'shadow-md' : 'shadow-sm'
                } ${isNext && isPreAdzan ? 'animate-soft-pulse' : ''}`}
                style={{
                  background: isNext ? theme.countdownCardBg : inactiveBg,
                  borderColor: isNext ? theme.accent : inactiveBorder,
                }}
              >
                <span
                  className="text-xs font-semibold lg:text-sm"
                  style={{ color: isNext ? '#FEF08A' : theme.textSecondary }}
                >
                  {item.label}
                </span>
                <span
                  className="mt-0.5 text-2xl font-bold leading-none tracking-tight tabular-nums lg:text-[32px]"
                  style={{ color: isNext ? '#FFFFFF' : theme.textPrimary }}
                >
                  {item.formattedTime}
                </span>
                {isNext && (
                  <span
                    className="mt-1 text-[10px] font-semibold tracking-wide"
                    style={{ color: '#CCFBF1' }}
                  >
                    Berikutnya
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <aside
      aria-label="Jadwal Waktu Sholat"
      className="relative z-10 flex h-full flex-col justify-between gap-3 rounded-2xl border p-4 lg:p-5"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.surfaceBorder,
      }}
    >
      {/* Ringkasan Countdown Utama */}
      <div
        className={`rounded-xl border px-4 py-3.5 text-center ${
          isPreAdzan ? 'animate-soft-pulse' : ''
        }`}
        style={{
          backgroundColor: isPreAdzan ? 'rgba(217, 119, 6, 0.2)' : theme.accentSoft,
          borderColor: isPreAdzan ? '#F59E0B' : `${theme.accent}55`,
        }}
      >
        <div
          className="text-xs font-semibold tracking-wider lg:text-sm"
          style={{ color: isPreAdzan ? '#FDE68A' : theme.accentBright }}
        >
          {resolvedState.phaseLabel}
        </div>
        <div
          className="mt-1.5 text-4xl font-bold leading-none tracking-tight tabular-nums lg:text-[42px]"
          style={{ color: isPreAdzan ? '#FEF3C7' : theme.textPrimary }}
          data-testid="tv-countdown"
        >
          {resolvedState.countdownFormatted}
        </div>
      </div>

      {/* Daftar 8 Waktu Sholat */}
      <div className="flex flex-1 flex-col justify-center divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        {schedule.map((item) => {
          const isNext = item.key === resolvedState.nextPrayer.key;
          return (
            <div
              key={item.key}
              className={`flex items-center justify-between px-3.5 py-2 transition-colors duration-300 ${
                isNext ? 'my-0.5 rounded-xl border' : ''
              }`}
              style={{
                backgroundColor: isNext ? theme.accent : 'transparent',
                borderColor: isNext ? theme.accentBright : 'rgba(255,255,255,0.06)',
              }}
            >
              <div className="flex items-baseline gap-2.5">
                <span
                  className={`text-base font-semibold lg:text-lg ${
                    isNext ? '' : ''
                  }`}
                  style={{ color: isNext ? theme.accentText : theme.textPrimary }}
                >
                  {item.label}
                </span>
                <span
                  className="font-arabic text-sm lg:text-base"
                  style={{
                    color: isNext ? `${theme.accentText}cc` : theme.textMuted,
                  }}
                >
                  {item.arabicLabel}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                {isNext && (
                  <span
                    className="hidden text-xs font-semibold sm:inline"
                    style={{ color: theme.accentText }}
                  >
                    Berikutnya
                  </span>
                )}
                <span
                  className="text-xl font-bold tabular-nums lg:text-2xl"
                  style={{ color: isNext ? theme.accentText : theme.textPrimary }}
                >
                  {item.formattedTime}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info Petugas Jum'at ringkas saat hari Jum'at */}
      {isFriday && fridayOfficers.showOnSchedule && (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-xs lg:text-[13px]"
          style={{
            backgroundColor: 'rgba(255,255,255,0.03)',
            borderColor: theme.surfaceBorder,
          }}
        >
          <div className="font-semibold" style={{ color: theme.accentBright }}>
            Petugas Jum&apos;at
          </div>
          <div className="mt-1 grid grid-cols-1 gap-0.5" style={{ color: theme.textSecondary }}>
            <div className="truncate">
              <span style={{ color: theme.textMuted }}>Khatib: </span>
              {fridayOfficers.khatib}
            </div>
            <div className="truncate">
              <span style={{ color: theme.textMuted }}>Imam: </span>
              {fridayOfficers.imam}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
