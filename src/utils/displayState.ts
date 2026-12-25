import type {
  CalculatedPrayerTime,
  DisplaySettings,
  ObligatoryPrayerKey,
  OverrideState,
  ResolvedDisplayState,
  StateDurations,
} from '../types/mosque';
import { getObligatoryPrayerLabel, getZonedDateParts } from './prayerTimes';

export function formatCountdownHHMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatCountdownMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function isWithinNightDimWindow(
  minutesFromMidnight: number,
  display: DisplaySettings
): boolean {
  if (display.manualDimOverride) return true;
  if (!display.autoDimNight) return false;
  const start = parseTimeToMinutes(display.dimStartTime);
  const end = parseTimeToMinutes(display.dimEndTime);
  if (start === end) return false;
  if (start > end) {
    // Rentang melewati tengah malam, mis. 22:00 - 03:30
    return minutesFromMidnight >= start || minutesFromMidnight < end;
  }
  return minutesFromMidnight >= start && minutesFromMidnight < end;
}

/**
 * Mencari waktu sholat wajib berikutnya berdasarkan waktu sekarang (WIB).
 * Jika sudah lewat Isya, mengembalikan Subuh keesokan hari (+1440 menit).
 */
export function findNextObligatoryPrayer(
  nowSecFromMidnight: number,
  schedule: CalculatedPrayerTime[]
): { nextPrayer: CalculatedPrayerTime; secondsUntilNext: number } {
  const obligatory = schedule.filter((p) => p.isObligatory);
  for (const prayer of obligatory) {
    const prayerSec = prayer.minutesFromMidnight * 60;
    if (prayerSec > nowSecFromMidnight) {
      return {
        nextPrayer: prayer,
        secondsUntilNext: prayerSec - nowSecFromMidnight,
      };
    }
  }
  // Sudah melewati Isya -> menuju Subuh besok
  const subuh = obligatory[0] ?? schedule[0];
  const tomorrowSubuhSec = (subuh.minutesFromMidnight + 1440) * 60;
  const tomorrowDate = new Date(subuh.date.getTime() + 86400_000);
  return {
    nextPrayer: { ...subuh, date: tomorrowDate },
    secondsUntilNext: Math.max(0, tomorrowSubuhSec - nowSecFromMidnight),
  };
}

/**
 * State Machine Layar TV Otomatis + Override Manual dari HP Admin.
 * Urutan otomatis per waktu sholat wajib:
 *   normal -> pre-adzan (H-N mnt) -> adzan (durasi) -> iqamah (durasi per sholat) -> sholat (layar tenang) -> normal
 */
export function resolveDisplayState(
  now: Date,
  timezoneOffsetHours: number,
  schedule: CalculatedPrayerTime[],
  durations: StateDurations,
  display: DisplaySettings,
  override: OverrideState
): ResolvedDisplayState {
  const parts = getZonedDateParts(now, timezoneOffsetHours);
  const nowSecFromMidnight = parts.hour * 3600 + parts.minute * 60 + parts.second;
  const isFriday = parts.dayOfWeek === 5;
  const isNightDim = isWithinNightDimWindow(parts.minutesFromMidnight, display);

  const { nextPrayer, secondsUntilNext } = findNextObligatoryPrayer(
    nowSecFromMidnight,
    schedule
  );

  // 1. Cek Override Manual dari Remote Admin
  if (override.mode !== 'auto') {
    const key: ObligatoryPrayerKey = override.prayerKey;
    const elapsedSec = override.triggeredAt > 0
      ? Math.max(0, Math.floor((now.getTime() - override.triggeredAt) / 1000))
      : 0;
    const iqamahTotalSec = (durations.iqamahMinutes[key] ?? 10) * 60;
    const adzanTotalSec = Math.max(30, durations.adzanMinutes * 60);
    const label = getObligatoryPrayerLabel(key, isFriday);

    if (override.mode === 'iqamah') {
      const remaining = Math.max(0, iqamahTotalSec - elapsedSec);
      return {
        mode: 'iqamah',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdownMMSS(remaining),
        phaseLabel: `Menuju Iqamah ${label}`,
        isManualOverride: true,
        isNightDim: false,
      };
    }

    if (override.mode === 'adzan') {
      const remaining = Math.max(0, adzanTotalSec - elapsedSec);
      return {
        mode: 'adzan',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdownMMSS(remaining),
        phaseLabel: `Saatnya Adzan ${label}`,
        isManualOverride: true,
        isNightDim: false,
      };
    }

    if (override.mode === 'sholat') {
      return {
        mode: 'sholat',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: secondsUntilNext,
        countdownFormatted: formatCountdownHHMMSS(secondsUntilNext),
        phaseLabel: `Sholat ${label} Sedang Berlangsung`,
        isManualOverride: true,
        isNightDim: true,
      };
    }

    if (override.mode === 'emergency') {
      return {
        mode: 'emergency',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: secondsUntilNext,
        countdownFormatted: formatCountdownHHMMSS(secondsUntilNext),
        phaseLabel: override.emergencyTitle || 'Pengumuman Penting',
        isManualOverride: true,
        isNightDim: false,
      };
    }

    // override.mode === 'normal'
    return {
      mode: 'normal',
      activePrayerKey: nextPrayer.key as ObligatoryPrayerKey,
      nextPrayer,
      countdownSeconds: secondsUntilNext,
      countdownFormatted: formatCountdownHHMMSS(secondsUntilNext),
      phaseLabel: `Menuju ${nextPrayer.label}`,
      isManualOverride: true,
      isNightDim,
    };
  }

  // 2. Siklus Otomatis berdasarkan jadwal sholat wajib hari ini
  const obligatory = schedule.filter((p) => p.isObligatory);
  const adzanSec = Math.max(0, durations.adzanMinutes * 60);
  const sholatSec = Math.max(0, durations.prayerModeMinutes * 60);

  for (const prayer of obligatory) {
    const key = prayer.key as ObligatoryPrayerKey;
    const startSec = prayer.minutesFromMidnight * 60;
    const iqamahSec = Math.max(0, (durations.iqamahMinutes[key] ?? 10) * 60);

    const adzanEnd = startSec + adzanSec;
    const iqamahEnd = adzanEnd + iqamahSec;
    const sholatEnd = iqamahEnd + sholatSec;

    if (nowSecFromMidnight >= startSec && nowSecFromMidnight < adzanEnd) {
      const remaining = adzanEnd - nowSecFromMidnight;
      return {
        mode: 'adzan',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdownMMSS(remaining),
        phaseLabel: `Saatnya Adzan ${prayer.label}`,
        isManualOverride: false,
        isNightDim: false,
      };
    }

    if (nowSecFromMidnight >= adzanEnd && nowSecFromMidnight < iqamahEnd) {
      const remaining = iqamahEnd - nowSecFromMidnight;
      return {
        mode: 'iqamah',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdownMMSS(remaining),
        phaseLabel: `Menuju Iqamah ${prayer.label}`,
        isManualOverride: false,
        isNightDim: false,
      };
    }

    if (nowSecFromMidnight >= iqamahEnd && nowSecFromMidnight < sholatEnd) {
      const remaining = sholatEnd - nowSecFromMidnight;
      return {
        mode: 'sholat',
        activePrayerKey: key,
        nextPrayer,
        countdownSeconds: remaining,
        countdownFormatted: formatCountdownMMSS(remaining),
        phaseLabel: `Sholat ${prayer.label}`,
        isManualOverride: false,
        isNightDim: true,
      };
    }
  }

  // 3. Cek fase Menjelang Adzan (pre-adzan)
  const preAdzanSec = Math.max(0, durations.preAdzanMinutes * 60);
  if (preAdzanSec > 0 && secondsUntilNext <= preAdzanSec && secondsUntilNext > 0) {
    return {
      mode: 'pre-adzan',
      activePrayerKey: nextPrayer.key as ObligatoryPrayerKey,
      nextPrayer,
      countdownSeconds: secondsUntilNext,
      countdownFormatted: formatCountdownHHMMSS(secondsUntilNext),
      phaseLabel: `Menjelang Adzan ${nextPrayer.label}`,
      isManualOverride: false,
      isNightDim,
    };
  }

  // 4. Normal
  return {
    mode: 'normal',
    activePrayerKey: nextPrayer.key as ObligatoryPrayerKey,
    nextPrayer,
    countdownSeconds: secondsUntilNext,
    countdownFormatted: formatCountdownHHMMSS(secondsUntilNext),
    phaseLabel: `Menuju ${nextPrayer.label}`,
    isManualOverride: false,
    isNightDim,
  };
}
