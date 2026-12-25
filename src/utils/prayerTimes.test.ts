import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MOSQUE_CONFIG } from '../data/defaultConfig';
import {
  calculatePrayerTimesForDate,
  getTodayPrayerSchedule,
} from './prayerTimes';
import { getActiveHijriDate, gregorianToHijri } from './hijriDate';
import {
  formatCountdownHHMMSS,
  isWithinNightDimWindow,
  resolveDisplayState,
} from './displayState';
import {
  buildYouTubeEmbedUrl,
  calculateEventCountdown,
  extractYouTubeId,
} from './islamicEvents';

test('calculates 8 prayer times for Tambun Utara Bekasi within expected WIB ranges', () => {
  // 2026-06-15 (musim kemarau Jawa Barat)
  const times = calculatePrayerTimesForDate(
    2026,
    6,
    15,
    DEFAULT_MOSQUE_CONFIG.coordinates,
    DEFAULT_MOSQUE_CONFIG.offsets
  );
  assert.equal(times.length, 8);
  const byKey = Object.fromEntries(times.map((t) => [t.key, t]));

  assert.ok(byKey.imsak.minutesFromMidnight < byKey.subuh.minutesFromMidnight);
  assert.equal(byKey.subuh.minutesFromMidnight - byKey.imsak.minutesFromMidnight, 10);
  assert.ok(byKey.subuh.formattedTime.startsWith('04:'));
  assert.ok(byKey.syuruq.formattedTime.startsWith('05:') || byKey.syuruq.formattedTime.startsWith('06:'));
  assert.ok(byKey.dzuhur.formattedTime.startsWith('11:') || byKey.dzuhur.formattedTime.startsWith('12:'));
  assert.ok(byKey.ashar.formattedTime.startsWith('15:'));
  assert.ok(byKey.maghrib.formattedTime.startsWith('17:'));
  assert.ok(byKey.isya.formattedTime.startsWith('18:') || byKey.isya.formattedTime.startsWith('19:'));
});

test('labels Dzuhur as Jum\'at on Fridays', () => {
  // 2026-12-25 is a Friday
  const times = calculatePrayerTimesForDate(
    2026,
    12,
    25,
    DEFAULT_MOSQUE_CONFIG.coordinates,
    DEFAULT_MOSQUE_CONFIG.offsets
  );
  const dzuhur = times.find((t) => t.key === 'dzuhur');
  assert.ok(dzuhur);
  assert.equal(dzuhur.label, "Jum'at");
  assert.equal(dzuhur.arabicLabel, 'الجمعة');
});

test('applies Maghrib rollover and manual adjustment on Hijri date', () => {
  const base = gregorianToHijri(2026, 12, 25);
  assert.ok(base.year >= 1447 && base.year <= 1449);

  // 19:00 WIB = 12:00 UTC (after Maghrib ~18:00 WIB)
  const afterMaghrib = new Date(Date.UTC(2026, 11, 25, 12, 0, 0));
  const resAfter = getActiveHijriDate(afterMaghrib, 7, 0, true, 18 * 60);
  assert.equal(resAfter.afterMaghribApplied, true);

  // 10:00 WIB = 03:00 UTC (before Maghrib)
  const beforeMaghrib = new Date(Date.UTC(2026, 11, 25, 3, 0, 0));
  const resBefore = getActiveHijriDate(beforeMaghrib, 7, 0, true, 18 * 60);
  assert.equal(resBefore.afterMaghribApplied, false);
  assert.notEqual(resAfter.formatted, resBefore.formatted);
});

test('night dim window wraps cleanly across midnight', () => {
  const d = {
    ...DEFAULT_MOSQUE_CONFIG.display,
    autoDimNight: true,
    manualDimOverride: false,
    dimStartTime: '22:00',
    dimEndTime: '03:30',
  };
  assert.equal(isWithinNightDimWindow(23 * 60, d), true);
  assert.equal(isWithinNightDimWindow(2 * 60, d), true);
  assert.equal(isWithinNightDimWindow(12 * 60, d), false);
});

test('display state machine transitions through pre-adzan, adzan, iqamah, sholat, and override', () => {
  const baseDate = new Date(Date.UTC(2026, 11, 25, 0, 0, 0)); // 07:00 WIB
  const schedule = getTodayPrayerSchedule(
    baseDate,
    DEFAULT_MOSQUE_CONFIG.coordinates,
    DEFAULT_MOSQUE_CONFIG.offsets
  );
  const maghrib = schedule.find((p) => p.key === 'maghrib')!;
  const durations = DEFAULT_MOSQUE_CONFIG.durations;
  const display = DEFAULT_MOSQUE_CONFIG.display;
  const autoOverride = { ...DEFAULT_MOSQUE_CONFIG.override, mode: 'auto' as const };

  // 3 minutes before Maghrib -> pre-adzan
  const preAdzanTime = new Date(maghrib.date.getTime() - 180_000);
  const sPre = resolveDisplayState(preAdzanTime, 7, schedule, durations, display, autoOverride);
  assert.equal(sPre.mode, 'pre-adzan');
  assert.equal(sPre.countdownFormatted, '00:03:00');

  // 30 seconds after Maghrib -> adzan
  const adzanTime = new Date(maghrib.date.getTime() + 30_000);
  const sAdzan = resolveDisplayState(adzanTime, 7, schedule, durations, display, autoOverride);
  assert.equal(sAdzan.mode, 'adzan');

  // 3 minutes after Maghrib (past 2m adzan) -> iqamah
  const iqamahTime = new Date(maghrib.date.getTime() + 180_000);
  const sIqamah = resolveDisplayState(iqamahTime, 7, schedule, durations, display, autoOverride);
  assert.equal(sIqamah.mode, 'iqamah');

  // 9 minutes after Maghrib (past 2m adzan + 6m iqamah) -> sholat
  const sholatTime = new Date(maghrib.date.getTime() + 9 * 60_000);
  const sSholat = resolveDisplayState(sholatTime, 7, schedule, durations, display, autoOverride);
  assert.equal(sSholat.mode, 'sholat');

  // Manual emergency override wins over schedule
  const sEmg = resolveDisplayState(preAdzanTime, 7, schedule, durations, display, {
    ...DEFAULT_MOSQUE_CONFIG.override,
    mode: 'emergency',
    emergencyTitle: 'Tes Darurat',
    emergencyMessage: 'Pesan uji',
  });
  assert.equal(sEmg.mode, 'emergency');
  assert.equal(sEmg.isManualOverride, true);
  assert.equal(formatCountdownHHMMSS(3661), '01:01:01');
});

test('calculates Islamic event countdown in days, hours, minutes, seconds', () => {
  const now = new Date(Date.UTC(2026, 11, 25, 10, 0, 0)); // 17:00 WIB
  const event = {
    id: 'evt-1',
    title: '1 Ramadhan 1448 H',
    subtitle: 'Tunggu keputusan pemerintah',
    targetDate: '2026-12-27',
    active: true,
  };
  const res = calculateEventCountdown(event, now, 7);
  assert.equal(res.isPast, false);
  assert.equal(res.days, 1);
  assert.equal(res.hours, 7);
  assert.equal(res.minutes, 0);
  assert.equal(res.seconds, 0);
});

test('extracts YouTube video IDs cleanly from watch, youtu.be, live, and raw ID formats', () => {
  assert.equal(extractYouTubeId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://www.youtube.com/live/dQw4w9WgXcQ?feature=share'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://example.com/not-youtube'), null);
  assert.ok(buildYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')?.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));
});
