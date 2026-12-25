import { AlertTriangle, VolumeX } from 'lucide-react';
import { ADZAN_DOME_IMAGE } from '../../data/defaultConfig';
import type { TVThemePalette } from '../../data/themes';
import type { OverrideState, ResolvedDisplayState } from '../../types/mosque';
import { getObligatoryPrayerLabel } from '../../utils/prayerTimes';
import { IslamicPatternBg } from './IslamicPatternBg';

interface TVStateOverlaysProps {
  resolvedState: ResolvedDisplayState;
  clockHHMMSS: string;
  mosqueName: string;
  isFriday: boolean;
  override: OverrideState;
  theme: TVThemePalette;
}

export function TVStateOverlays({
  resolvedState,
  clockHHMMSS,
  mosqueName,
  isFriday,
  override,
  theme,
}: TVStateOverlaysProps) {
  const { mode, activePrayerKey, countdownFormatted } = resolvedState;
  if (mode === 'normal' || mode === 'pre-adzan') return null;

  const prayerLabel = getObligatoryPrayerLabel(activePrayerKey, isFriday);

  // Mode Sholat (Layar Tenang): hitam pekat sangat redup menjaga kekhusyukan
  if (mode === 'sholat') {
    return (
      <div
        className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#020403] px-8 text-center"
        role="status"
        aria-live="polite"
      >
        <div className="text-6xl font-light tracking-wider text-white/30 tabular-nums lg:text-8xl">
          {clockHHMMSS}
        </div>
        <div className="mt-10 flex items-center gap-3 text-lg font-medium text-white/35 lg:text-2xl">
          <VolumeX className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>Mohon Nonaktifkan Nada Dering HP</span>
        </div>
        <p className="mt-3 text-sm text-white/20 lg:text-base">
          Sholat {prayerLabel} · {mosqueName}
        </p>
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
