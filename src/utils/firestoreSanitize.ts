import type { InfoSlide, MosqueConfig } from '../types/mosque';

/**
 * Konstanta validasi sinkron dengan firebase-blueprint.json & firestore.rules.
 * Seluruh payload keluar menuju Firestore disanitasi agar tidak melanggar batas
 * ukuran/tipe dan tidak pernah menyertakan rahasia lokal (adminPin, sync tokens).
 */
export const DISPLAY_CONSTRAINTS = {
  maxNameLen: 120,
  maxSubtitleLen: 240,
  maxUrlLen: 2048,
  maxCityLen: 80,
  maxContacts: 15,
  maxContactIdLen: 64,
  maxContactNameLen: 100,
  maxContactPhoneLen: 40,
  maxSlides: 30,
  maxSlideIdLen: 80,
  maxSlideTitleLen: 180,
  maxTicker: 30,
  maxTickerIdLen: 80,
  maxTickerTextLen: 500,
  maxEmergencyTitleLen: 140,
  maxEmergencyMessageLen: 600,
  maxDimTimeLen: 8,
} as const;

const VALID_THEMES = new Set([
  'bright-emerald',
  'emerald-gold',
  'midnight-sapphire',
  'warm-charcoal',
]);

const VALID_LAYOUTS = new Set(['syiarhub-split', 'side-panel', 'bottom-bar']);
const VALID_TICKER_SPEEDS = new Set(['slow', 'medium', 'fast']);
const VALID_OVERRIDE_MODES = new Set([
  'auto',
  'normal',
  'adzan',
  'iqamah',
  'sholat',
  'emergency',
]);
const VALID_PRAYER_KEYS = new Set(['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']);
const VALID_SLIDE_TYPES = new Set([
  'poster',
  'kajian',
  'finance',
  'donation',
  'friday-officers',
  'quote',
  'youtube',
]);

function clampStr(value: unknown, maxLen: number): string {
  const s = typeof value === 'string' ? value : '';
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, n));
}

function finiteNum(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function sanitizeTimeHHMM(value: unknown, fallback: string): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^\d{1,2}:\d{2}$/.test(s) && s.length >= 4 && s.length <= 8 ? s : fallback;
}

function isOversizedBase64(url: string | undefined): boolean {
  return typeof url === 'string' && url.length > DISPLAY_CONSTRAINTS.maxUrlLen;
}

function sanitizeSlide(raw: InfoSlide, idx: number): InfoSlide {
  const base = {
    id: clampStr(raw.id || `slide-${idx}`, DISPLAY_CONSTRAINTS.maxSlideIdLen),
    type: VALID_SLIDE_TYPES.has(raw.type) ? raw.type : 'poster',
    title: clampStr(raw.title || 'Informasi Masjid', DISPLAY_CONSTRAINTS.maxSlideTitleLen),
    active: Boolean(raw.active),
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : idx,
    ...(typeof raw.durationSeconds === 'number' && Number.isFinite(raw.durationSeconds)
      ? { durationSeconds: clampNum(raw.durationSeconds, 5, 60, 10) }
      : {}),
  };

  if (raw.type === 'poster') {
    return {
      ...base,
      type: 'poster',
      subtitle: clampStr(raw.subtitle, 500),
      imageUrl: isOversizedBase64(raw.imageUrl) ? '' : clampStr(raw.imageUrl, DISPLAY_CONSTRAINTS.maxUrlLen),
      caption: clampStr(raw.caption ?? '', 180),
    };
  }
  if (raw.type === 'kajian') {
    return {
      ...base,
      type: 'kajian',
      speaker: clampStr(raw.speaker, 140),
      scheduleLabel: clampStr(raw.scheduleLabel, 160),
      location: clampStr(raw.location, 160),
      notes: clampStr(raw.notes ?? '', 400),
      backgroundUrl: isOversizedBase64(raw.backgroundUrl)
        ? ''
        : clampStr(raw.backgroundUrl ?? '', DISPLAY_CONSTRAINTS.maxUrlLen),
    };
  }
  if (raw.type === 'finance') {
    return {
      ...base,
      type: 'finance',
      periodLabel: clampStr(raw.periodLabel, 120),
      openingBalance: Number.isFinite(raw.openingBalance) ? raw.openingBalance : 0,
      income: Number.isFinite(raw.income) ? raw.income : 0,
      expense: Number.isFinite(raw.expense) ? raw.expense : 0,
      note: clampStr(raw.note ?? '', 400),
    };
  }
  if (raw.type === 'donation') {
    return {
      ...base,
      type: 'donation',
      programLabel: clampStr(raw.programLabel, 140),
      bankName: clampStr(raw.bankName, 120),
      accountNumber: clampStr(raw.accountNumber, 80),
      accountHolder: clampStr(raw.accountHolder, 120),
      nmid: clampStr(raw.nmid ?? '', 80),
      qrisImageUrl: isOversizedBase64(raw.qrisImageUrl)
        ? ''
        : clampStr(raw.qrisImageUrl ?? '', DISPLAY_CONSTRAINTS.maxUrlLen),
      note: clampStr(raw.note ?? '', 400),
    };
  }
  if (raw.type === 'friday-officers') {
    return {
      ...base,
      type: 'friday-officers',
      note: clampStr(raw.note ?? '', 400),
    };
  }
  if (raw.type === 'quote') {
    return {
      ...base,
      type: 'quote',
      arabicText: clampStr(raw.arabicText, 800),
      translation: clampStr(raw.translation, 800),
      source: clampStr(raw.source, 160),
      categoryLabel: clampStr(raw.categoryLabel ?? '', 100),
    };
  }
  return {
    ...base,
    type: 'youtube',
    youtubeUrl: clampStr(raw.youtubeUrl, DISPLAY_CONSTRAINTS.maxUrlLen),
    subtitle: clampStr(raw.subtitle ?? '', 300),
    mute: raw.mute !== false,
    fallbackImageUrl: isOversizedBase64(raw.fallbackImageUrl)
      ? ''
      : clampStr(raw.fallbackImageUrl ?? '', DISPLAY_CONSTRAINTS.maxUrlLen),
  };
}

/**
 * Mengonversi MosqueConfig menjadi dokumen publik aman untuk Firestore
 * (tanpa adminPin dan tanpa sync credentials/token).
 */
export function buildFirestoreDisplayPayload(
  config: MosqueConfig,
  updatedByUid: string
): {
  payload: Record<string, unknown>;
  droppedOversizedImages: boolean;
} {
  let droppedOversizedImages = isOversizedBase64(config.identity.logoUrl);

  const slides = config.slides.slice(0, DISPLAY_CONSTRAINTS.maxSlides).map((s, idx) => {
    if (
      (s.type === 'poster' && isOversizedBase64(s.imageUrl)) ||
      (s.type === 'kajian' && isOversizedBase64(s.backgroundUrl)) ||
      (s.type === 'donation' && isOversizedBase64(s.qrisImageUrl)) ||
      (s.type === 'youtube' && isOversizedBase64(s.fallbackImageUrl))
    ) {
      droppedOversizedImages = true;
    }
    return sanitizeSlide(s, idx);
  });

  const contacts = config.identity.contacts
    .slice(0, DISPLAY_CONSTRAINTS.maxContacts)
    .map((c, idx) => ({
      id: clampStr(c.id || `cp-${idx}`, DISPLAY_CONSTRAINTS.maxContactIdLen),
      name: clampStr(c.name, DISPLAY_CONSTRAINTS.maxContactNameLen),
      phone: clampStr(c.phone, DISPLAY_CONSTRAINTS.maxContactPhoneLen),
    }));

  const ticker = config.ticker
    .slice(0, DISPLAY_CONSTRAINTS.maxTicker)
    .map((t, idx) => ({
      id: clampStr(t.id || `tick-${idx}`, DISPLAY_CONSTRAINTS.maxTickerIdLen),
      text: clampStr(t.text, DISPLAY_CONSTRAINTS.maxTickerTextLen),
      active: Boolean(t.active),
      priority: t.priority === 'urgent' ? 'urgent' : 'normal',
    }));

  return {
    droppedOversizedImages,
    payload: {
      schemaVersion: clampNum(config.schemaVersion, 1, 20, 2),
      updatedByUid,
      identity: {
        name: clampStr(config.identity.name || 'Masjid Al Ikhlas', DISPLAY_CONSTRAINTS.maxNameLen),
        subtitle: clampStr(config.identity.subtitle, DISPLAY_CONSTRAINTS.maxSubtitleLen),
        logoUrl: isOversizedBase64(config.identity.logoUrl)
          ? ''
          : clampStr(config.identity.logoUrl, DISPLAY_CONSTRAINTS.maxUrlLen),
        cityLabel: clampStr(config.identity.cityLabel, DISPLAY_CONSTRAINTS.maxCityLen),
        contacts,
      },
      coordinates: {
        latitude: finiteNum(config.coordinates.latitude, -6.2248),
        longitude: finiteNum(config.coordinates.longitude, 107.0642),
        timezoneOffsetHours: finiteNum(config.coordinates.timezoneOffsetHours, 7),
        elevationMeters: finiteNum(config.coordinates.elevationMeters, 18),
        fajrAngle: finiteNum(config.coordinates.fajrAngle, 20),
        ishaAngle: finiteNum(config.coordinates.ishaAngle, 18),
      },
      offsets: {
        globalIhtiyat: finiteNum(config.offsets.globalIhtiyat, 2),
        imsak: finiteNum(config.offsets.imsak, 0),
        subuh: finiteNum(config.offsets.subuh, 0),
        syuruq: finiteNum(config.offsets.syuruq, 0),
        dhuha: finiteNum(config.offsets.dhuha, 0),
        dzuhur: finiteNum(config.offsets.dzuhur, 0),
        ashar: finiteNum(config.offsets.ashar, 0),
        maghrib: finiteNum(config.offsets.maghrib, 0),
        isya: finiteNum(config.offsets.isya, 0),
      },
      durations: {
        preAdzanMinutes: finiteNum(config.durations.preAdzanMinutes, 5),
        adzanMinutes: finiteNum(config.durations.adzanMinutes, 2),
        prayerModeMinutes: finiteNum(config.durations.prayerModeMinutes, 10),
        iqamahMinutes: {
          subuh: finiteNum(config.durations.iqamahMinutes?.subuh, 12),
          dzuhur: finiteNum(config.durations.iqamahMinutes?.dzuhur, 10),
          ashar: finiteNum(config.durations.iqamahMinutes?.ashar, 8),
          maghrib: finiteNum(config.durations.iqamahMinutes?.maghrib, 6),
          isya: finiteNum(config.durations.iqamahMinutes?.isya, 10),
        },
      },
      hijri: {
        adjustmentDays: finiteNum(config.hijri.adjustmentDays, 0),
        switchAtMaghrib: Boolean(config.hijri.switchAtMaghrib),
      },
      islamicEvents: {
        enabled: Boolean(config.islamicEvents.enabled),
        rotateSeconds: clampNum(config.islamicEvents.rotateSeconds, 4, 60, 8),
        items: (Array.isArray(config.islamicEvents.items) ? config.islamicEvents.items : [])
          .slice(0, 12)
          .map((item, idx) => ({
            id: clampStr(item?.id || `evt-${idx}`, 80),
            title: clampStr(item?.title || '', 120),
            subtitle: clampStr(item?.subtitle || '', 180),
            targetDate: clampStr(item?.targetDate || '', 20),
            active: Boolean(item?.active),
          })),
      },
      fridayOfficers: {
        dateLabel: clampStr(config.fridayOfficers.dateLabel, 100),
        khatib: clampStr(config.fridayOfficers.khatib, 140),
        imam: clampStr(config.fridayOfficers.imam, 140),
        muadzin: clampStr(config.fridayOfficers.muadzin, 140),
        bilal: clampStr(config.fridayOfficers.bilal, 140),
        showOnSchedule: Boolean(config.fridayOfficers.showOnSchedule),
      },
      display: {
        themeId: VALID_THEMES.has(config.display.themeId) ? config.display.themeId : 'bright-emerald',
        layoutId: VALID_LAYOUTS.has(config.display.layoutId) ? config.display.layoutId : 'syiarhub-split',
        slideDurationSeconds: clampNum(config.display.slideDurationSeconds, 5, 60, 10),
        tickerSpeed: VALID_TICKER_SPEEDS.has(config.display.tickerSpeed) ? config.display.tickerSpeed : 'medium',
        antiBurnIn: Boolean(config.display.antiBurnIn),
        autoDimNight: Boolean(config.display.autoDimNight),
        dimStartTime: sanitizeTimeHHMM(config.display.dimStartTime, '22:00'),
        dimEndTime: sanitizeTimeHHMM(config.display.dimEndTime, '03:30'),
        manualDimOverride: Boolean(config.display.manualDimOverride),
        soundEnabled: Boolean(config.display.soundEnabled),
        showQrPairing: Boolean(config.display.showQrPairing),
        wakeLockEnabled: Boolean(config.display.wakeLockEnabled),
      },
      override: {
        mode: VALID_OVERRIDE_MODES.has(config.override.mode) ? config.override.mode : 'auto',
        prayerKey: VALID_PRAYER_KEYS.has(config.override.prayerKey) ? config.override.prayerKey : 'maghrib',
        triggeredAt: Number.isFinite(config.override.triggeredAt) ? config.override.triggeredAt : 0,
        emergencyTitle: clampStr(config.override.emergencyTitle, DISPLAY_CONSTRAINTS.maxEmergencyTitleLen),
        emergencyMessage: clampStr(config.override.emergencyMessage, DISPLAY_CONSTRAINTS.maxEmergencyMessageLen),
      },
      slides,
      ticker,
    },
  };
}
