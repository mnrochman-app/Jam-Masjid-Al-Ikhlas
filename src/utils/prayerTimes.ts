import type {
  CalculatedPrayerTime,
  ObligatoryPrayerKey,
  PrayerCoordinates,
  PrayerKey,
  PrayerOffsets,
} from '../types/mosque';

/**
 * Mesin Perhitungan Waktu Sholat Offline-First
 * Standar Kementerian Agama Republik Indonesia:
 * - Sudut Subuh (Fajr): 20° di bawah ufuk
 * - Sudut Isya (Isha): 18° di bawah ufuk
 * - Ashar: Mazhab Syafi'i (panjang bayangan = 1x tinggi benda + bayangan dzuhur)
 * - Ihtiyat (kehati-hatian): default +2 menit (dapat diubah di Pengaturan)
 * - Imsak: 10 menit sebelum Subuh
 * - Dhuha: 24 menit setelah Syuruq
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function dsin(deg: number): number {
  return Math.sin(deg * DEG2RAD);
}

function dcos(deg: number): number {
  return Math.cos(deg * DEG2RAD);
}

function dtan(deg: number): number {
  return Math.tan(deg * DEG2RAD);
}

function darcsin(val: number): number {
  return Math.asin(Math.max(-1, Math.min(1, val))) * RAD2DEG;
}

function darccos(val: number): number {
  return Math.acos(Math.max(-1, Math.min(1, val))) * RAD2DEG;
}

function darccot(val: number): number {
  return Math.atan(1 / val) * RAD2DEG;
}

function darctan2(y: number, x: number): number {
  return Math.atan2(y, x) * RAD2DEG;
}

function fixAngle(angle: number): number {
  return angle - 360 * Math.floor(angle / 360);
}

function fixHour(hour: number): number {
  return hour - 24 * Math.floor(hour / 24);
}

/**
 * Menghitung Julian Day untuk tanggal Gregorian (tahun, bulan 1-12, hari).
 */
export function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    B -
    1524.5
  );
}

/**
 * Menghitung Deklinasi Matahari (derajat) dan Equation of Time (jam).
 */
function sunPosition(jd: number): { declination: number; eqTimeHours: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqTimeHours = q / 15 - fixHour(RA);
  const declination = darcsin(dsin(e) * dsin(L));
  return { declination, eqTimeHours };
}

/**
 * Menghitung hour angle (dalam jam) saat matahari berada pada sudut ketinggian tertentu.
 */
function sunAngleOffsetHours(
  altitudeDeg: number,
  latitude: number,
  declination: number
): number {
  const numerator = dsin(altitudeDeg) - dsin(latitude) * dsin(declination);
  const denominator = dcos(latitude) * dcos(declination);
  const cosH = Math.max(-1, Math.min(1, numerator / denominator));
  return darccos(cosH) / 15;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export const PRAYER_LABELS: Record<PrayerKey, { label: string; arabic: string; obligatory: boolean }> = {
  imsak: { label: 'Imsak', arabic: 'الإمساك', obligatory: false },
  subuh: { label: 'Subuh', arabic: 'الفجر', obligatory: true },
  syuruq: { label: 'Syuruq', arabic: 'الشروق', obligatory: false },
  dhuha: { label: 'Dhuha', arabic: 'الضحى', obligatory: false },
  dzuhur: { label: 'Dzuhur', arabic: 'الظهر', obligatory: true },
  ashar: { label: 'Ashar', arabic: 'العصر', obligatory: true },
  maghrib: { label: 'Maghrib', arabic: 'المغرب', obligatory: true },
  isya: { label: 'Isya', arabic: 'العشاء', obligatory: true },
};

/**
 * Mengambil komponen tahun, bulan, hari, jam, menit, detik di zona waktu WIB (Asia/Jakarta).
 */
export function getZonedDateParts(
  date: Date,
  timezoneOffsetHours = 7
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0 = Ahad, 5 = Jum'at
  minutesFromMidnight: number;
} {
  const shiftedMs = date.getTime() + timezoneOffsetHours * 3600_000;
  const shifted = new Date(shiftedMs);
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const second = shifted.getUTCSeconds();
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour,
    minute,
    second,
    dayOfWeek: shifted.getUTCDay(),
    minutesFromMidnight: hour * 60 + minute + second / 60,
  };
}

/**
 * Membuat instance Date (UTC epoch akurat) untuk hari & menit tertentu di zona waktu target.
 */
export function createDateInZone(
  year: number,
  month: number,
  day: number,
  minutesFromMidnight: number,
  timezoneOffsetHours = 7
): Date {
  const roundedMinutes = Math.round(minutesFromMidnight);
  const hours = Math.floor(roundedMinutes / 60);
  const mins = roundedMinutes % 60;
  const utcMs =
    Date.UTC(year, month - 1, day, hours, mins, 0, 0) - timezoneOffsetHours * 3600_000;
  return new Date(utcMs);
}

/**
 * Menghitung 8 jadwal waktu sholat untuk tanggal Gregorian tertentu.
 */
export function calculatePrayerTimesForDate(
  year: number,
  month: number,
  day: number,
  coords: PrayerCoordinates,
  offsets: PrayerOffsets
): CalculatedPrayerTime[] {
  const { latitude, longitude, timezoneOffsetHours, elevationMeters, fajrAngle, ishaAngle } = coords;
  const jd = julianDate(year, month, day) - longitude / (15 * 24);
  const { declination, eqTimeHours } = sunPosition(jd + 0.5);

  const dhuhrHour = fixHour(12 + timezoneOffsetHours - longitude / 15 - eqTimeHours);

  // Koreksi dip ketinggian ufuk untuk Syuruq & Maghrib
  const horizonDip = 0.0347 * Math.sqrt(Math.max(0, elevationMeters));
  const sunriseSunsetAltitude = -(0.833 + horizonDip);

  const fajrOffset = sunAngleOffsetHours(-fajrAngle, latitude, declination);
  const sunriseOffset = sunAngleOffsetHours(sunriseSunsetAltitude, latitude, declination);
  const ishaOffset = sunAngleOffsetHours(-ishaAngle, latitude, declination);

  // Ashar Mazhab Syafi'i (shadow factor = 1)
  const asrAltitude = darccot(1 + dtan(Math.abs(latitude - declination)));
  const asrOffset = sunAngleOffsetHours(asrAltitude, latitude, declination);

  const ihtiyat = offsets.globalIhtiyat;

  const rawMinutes: Record<PrayerKey, number> = {
    subuh: (dhuhrHour - fajrOffset) * 60 + ihtiyat + offsets.subuh,
    imsak: (dhuhrHour - fajrOffset) * 60 + ihtiyat + offsets.subuh - 10 + offsets.imsak,
    // Syuruq tidak ditambah ihtiyat agar tidak melewati waktu terbit
    syuruq: (dhuhrHour - sunriseOffset) * 60 + offsets.syuruq,
    dhuha: (dhuhrHour - sunriseOffset) * 60 + 24 + offsets.dhuha,
    dzuhur: dhuhrHour * 60 + ihtiyat + offsets.dzuhur,
    ashar: (dhuhrHour + asrOffset) * 60 + ihtiyat + offsets.ashar,
    maghrib: (dhuhrHour + sunriseOffset) * 60 + ihtiyat + offsets.maghrib,
    isya: (dhuhrHour + ishaOffset) * 60 + ihtiyat + offsets.isya,
  };

  // Pastikan hari Jum'at menampilkan label Jum'at untuk Dzuhur
  const targetDayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const isFriday = targetDayOfWeek === 5;

  const order: PrayerKey[] = [
    'imsak',
    'subuh',
    'syuruq',
    'dhuha',
    'dzuhur',
    'ashar',
    'maghrib',
    'isya',
  ];

  return order.map((key) => {
    const mins = Math.round(rawMinutes[key]);
    const meta = PRAYER_LABELS[key];
    return {
      key,
      label: key === 'dzuhur' && isFriday ? "Jum'at" : meta.label,
      arabicLabel: key === 'dzuhur' && isFriday ? 'الجمعة' : meta.arabic,
      minutesFromMidnight: mins,
      formattedTime: formatMinutesToHHMM(mins),
      isObligatory: meta.obligatory,
      date: createDateInZone(year, month, day, mins, timezoneOffsetHours),
    };
  });
}

export function getTodayPrayerSchedule(
  now: Date,
  coords: PrayerCoordinates,
  offsets: PrayerOffsets
): CalculatedPrayerTime[] {
  const parts = getZonedDateParts(now, coords.timezoneOffsetHours);
  return calculatePrayerTimesForDate(parts.year, parts.month, parts.day, coords, offsets);
}

export function getObligatoryPrayerLabel(key: ObligatoryPrayerKey, isFriday: boolean): string {
  if (key === 'dzuhur' && isFriday) return "Jum'at";
  return PRAYER_LABELS[key].label;
}
