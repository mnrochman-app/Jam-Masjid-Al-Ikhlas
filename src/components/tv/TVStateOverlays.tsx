import { AlertTriangle, VolumeX } from 'lucide-react';
import { ADZAN_DOME_IMAGE } from '../../data/defaultConfig';
import type { TVThemePalette } from '../../data/themes';
import type { OverrideState, ResolvedDisplayState } from '../../types/mosque';
import { getObligatoryPrayerLabel } from '../../utils/prayerTimes';
import { AnalogClock } from './AnalogClock';
import { IslamicPatternBg } from './IslamicPatternBg';

interface TVStateOverlaysProps {
  resolvedState: ResolvedDisplayState;
  clockHHMMSS: string;
  fullDate: string;
  hijriDate: string;
  mosqueName: string;
  isFriday: boolean;
  override: OverrideState;
  theme: TVThemePalette;
}

export function TVStateOverlays({
  resolvedState,
  clockHHMMSS,
  fullDate,
  hijriDate,
  mosqueName,
  isFriday,
  override,
  theme,
}: TVStateOverlaysProps) {
  const { mode, activePrayerKey, countdownFormatted } = resolvedState;
  if (mode === 'normal' || mode === 'pre-adzan') return null;

  const prayerLabel = getObligatoryPrayerLabel(activePrayerKey, isFriday);

  // Mode Sholat (Pelaksanaan Sholat setelah Iqamah): jam analog lengkap + hari & tanggal, redup khusyuk
  if (mode === 'sholat') {
    return (
      <div
        className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 py-6 text-center"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #0B1B16 0%, #050B09 58%, #020403 100%)',
        }}
        role="status"
        aria-live="polite"
        data-testid="tv-sholat-overlay"
      >
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/65 lg:text-sm">
          Sholat {prayerLabel} · {mosqueName}
        </p>

        <AnalogClock clockHHMMSS={clockHHMMSS} />

        <div className="mt-5 flex flex-col items-center" data-testid="sholat-date">
          <div className="text-2xl font-semibold leading-tight tracking-tight text-slate-100/88 lg:text-3xl">
            {fullDate}
          </div>
          <div className="mt-1.5 text-base font-medium leading-tight text-amber-300/75 lg:text-xl">
            {hijriDate}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5 text-sm font-medium text-emerald-100/50 lg:text-base">
          <VolumeX className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" aria-hidden="true" />
          <span>Mohon Nonaktifkan Nada Dering HP</span>
        </div>
      </div>
    );
  }

  // Mode Pengumuman Darurat
  if (mode === 'emergency') {
    return (
      <div
        className="fixed inset-0 z-40 flex flex-col items-center justify-center px-10 text-center"
        style={{
          background: 'linear-gradient(145deg, #270A0A 0%, #450A0A 55%, #1C0707 100%)',
        }}
        role="alert"
      >
        <IslamicPatternBg strokeColor="rgba(252, 165, 165, 0.08)" />
        <div className="relative z-10 flex max-w-4xl flex-col items-center">
          <AlertTriangle className="h-16 w-16 text-amber-300 lg:h-20 lg:w-20" aria-hidden="true" />
          <h2 className="mt-6 text-4xl font-bold tracking-tight text-white [text-wrap:balance] lg:text-6xl">
            {override.emergencyTitle || 'Pengumuman Penting'}
          </h2>
          <p className="mt-6 max-w-3xl text-2xl leading-relaxed text-amber-100 lg:text-4xl">
            {override.emergencyMessage}
          </p>
          <div className="mt-12 text-xl font-medium tracking-wider text-white/60 tabular-nums">
            {clockHHMMSS} WIB · {mosqueName}
          </div>
        </div>
      </div>
    );
  }

  // Mode Adzan
  if (mode === 'adzan') {
    return (
      <div
        className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-8 text-center"
        style={{ background: theme.bgGradient }}
        role="status"
        aria-live="polite"
      >
        <img
          src={ADZAN_DOME_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/65" />
        <div className="relative z-10 flex flex-col items-center">
          <p
            className="font-arabic text-3xl lg:text-5xl"
            style={{ color: theme.accentBright }}
          >
            حَيَّ عَلَى الصَّلَاةِ
          </p>
          <h2 className="mt-4 text-4xl font-bold tracking-tight text-white lg:text-7xl">
            Saatnya Adzan {prayerLabel}
          </h2>
          <div
            className="mt-8 text-6xl font-bold leading-none tabular-nums lg:text-8xl"
            style={{ color: theme.accentBright }}
          >
            {clockHHMMSS}
          </div>
          <p className="mt-8 max-w-2xl text-xl text-slate-200 lg:text-2xl">
            Mari bersiap memenuhi panggilan Allah di {mosqueName}.
          </p>
          <p className="mt-4 text-sm tracking-wider text-white/60 tabular-nums lg:text-base">
            Sisa waktu adzan {countdownFormatted}
          </p>
        </div>
      </div>
    );
  }

  // Mode Countdown Iqamah
  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-8 text-center"
      style={{ background: theme.bgGradient }}
      role="status"
      aria-live="polite"
    >
      <IslamicPatternBg strokeColor={theme.patternStroke} />
      <div className="relative z-10 flex flex-col items-center">
        <p
          className="text-lg font-semibold tracking-widest lg:text-2xl"
          style={{ color: theme.accentBright }}
        >
          Menuju Iqamah {prayerLabel}
        </p>
        <div
          className="mt-6 text-[96px] font-bold leading-none tracking-tight tabular-nums sm:text-[132px] lg:text-[176px]"
          style={{ color: theme.textPrimary }}
        >
          {countdownFormatted}
        </div>
        <div
          className="my-8 h-px w-36"
          style={{ backgroundColor: `${theme.accent}77` }}
          aria-hidden="true"
        />
        <p className="text-2xl font-semibold text-white lg:text-4xl">
          Mari Luruskan &amp; Rapatkan Shaf
        </p>
        <p className="mt-3 text-base text-slate-300 lg:text-xl">
          Mohon nonaktifkan nada dering HP sebelum sholat dimulai · {clockHHMMSS} WIB
        </p>
      </div>
    </div>
  );
}
