import { getZonedDateParts } from './prayerTimes';

/**
 * Utilitas Tanggal Masehi (Bahasa Indonesia) & Tanggal Hijriah Offline-First
 * Mendukung koreksi manual (-2 s.d. +2 hari) dan pergantian tanggal Hijriah
 * tepat ketika waktu Maghrib masuk.
 */

export const INDO_DAYS = [
  'Ahad',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  "Jum'at",
  'Sabtu',
] as const;

export const INDO_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const HIJRI_MONTHS_ID = [
  'Muharram',
  'Shafar',
  "Rabi'ul Awal",
  "Rabi'ul Akhir",
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawwal',
  'Dzulqa’dah',
  'Dzulhijjah',
] as const;

export interface HijriDateResult {
  day: number;
  month: number; // 1-12
  monthName: string;
  year: number;
  formatted: string;
  afterMaghribApplied: boolean;
}

/**
 * Konversi Gregorian ke Julian Day Number integer (midday UTC)
 * lalu ke kalender Hijriah Tabular (Kuwaiti Algorithm) yang akurat offline ±1 hari
 * dan dapat dikalibrasi oleh DKM melalui adjustmentDays (-2..+2).
 */
export function gregorianToHijri(year: number, month: number, day: number): {
  day: number;
  month: number;
  year: number;
} {
  let m = month;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  let a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10) b = -10;
    if (m === 10 && day > 4) b = -10;
  }

  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524;

  const iyear = 10631 / 30;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60;

  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631);
  z = z - 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const hy = 30 * cyc + j;
  z = z - Math.floor(j * iyear + shift1);
  let hm = Math.floor((z + 28.5001) / 29.5);
  if (hm === 13) hm = 12;
  const hd = z - Math.floor(29.5001 * hm - 29);

  return {
    day: Math.max(1, Math.min(30, hd)),
    month: Math.max(1, Math.min(12, hm)),
    year: hy,
  };
}

/**
 * Menghitung tanggal Hijriah aktif untuk Display TV dengan memperhitungkan
 * koreksi manual dan aturan pergantian hari saat Maghrib.
 */
export function getActiveHijriDate(
  now: Date,
  timezoneOffsetHours: number,
  adjustmentDays: number,
  switchAtMaghrib: boolean,
  maghribMinutesFromMidnight: number
): HijriDateResult {
  const parts = getZonedDateParts(now, timezoneOffsetHours);
  const isAfterMaghrib =
    switchAtMaghrib && parts.minutesFromMidnight >= maghribMinutesFromMidnight;

  const extraDays = (isAfterMaghrib ? 1 : 0) + adjustmentDays;
  const adjustedUtc = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + extraDays, 12, 0, 0)
  );

  const h = gregorianToHijri(
    adjustedUtc.getUTCFullYear(),
    adjustedUtc.getUTCMonth() + 1,
    adjustedUtc.getUTCDate()
  );

  const monthName = HIJRI_MONTHS_ID[h.month - 1] ?? 'Muharram';

  return {
    day: h.day,
    month: h.month,
    monthName,
    year: h.year,
    formatted: `${h.day} ${monthName} ${h.year} H`,
    afterMaghribApplied: isAfterMaghrib,
  };
}

export function formatIndonesianDate(now: Date, timezoneOffsetHours = 7): {
  dayName: string;
  fullDate: string;
  clockHHMMSS: string;
  isFriday: boolean;
} {
  const parts = getZonedDateParts(now, timezoneOffsetHours);
  const dayName = INDO_DAYS[parts.dayOfWeek] ?? 'Senin';
  const monthName = INDO_MONTHS[parts.month - 1] ?? 'Januari';
  const hh = String(parts.hour).padStart(2, '0');
  const mm = String(parts.minute).padStart(2, '0');
  const ss = String(parts.second).padStart(2, '0');

  return {
    dayName,
    fullDate: `${dayName}, ${parts.day} ${monthName} ${parts.year}`,
    clockHHMMSS: `${hh}:${mm}:${ss}`,
    isFriday: parts.dayOfWeek === 5,
  };
}
