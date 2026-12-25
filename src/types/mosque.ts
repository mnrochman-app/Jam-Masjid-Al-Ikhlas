/**
 * Skema data utama Aplikasi Display Masjid Al Ikhlas.
 * Dirancang bersih dan serializable ke JSON agar mudah disinkronkan
 * melalui LocalStorage + BroadcastChannel, Firebase Realtime Database,
 * maupun REST API eksternal (PHP/MySQL, Node.js, dll).
 */

export type ThemeId =
  | 'bright-emerald'
  | 'emerald-gold'
  | 'midnight-sapphire'
  | 'warm-charcoal';

export type TVLayoutId = 'syiarhub-split' | 'side-panel' | 'bottom-bar';

export type PrayerKey =
  | 'imsak'
  | 'subuh'
  | 'syuruq'
  | 'dhuha'
  | 'dzuhur'
  | 'ashar'
  | 'maghrib'
  | 'isya';

export type ObligatoryPrayerKey = 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export type TVDisplayMode =
  | 'normal'
  | 'pre-adzan'
  | 'adzan'
  | 'iqamah'
  | 'sholat'
  | 'emergency';

export type OverrideMode = 'auto' | 'normal' | 'adzan' | 'iqamah' | 'sholat' | 'emergency';

export type SlideType =
  | 'poster'
  | 'kajian'
  | 'finance'
  | 'donation'
  | 'friday-officers'
  | 'quote'
  | 'youtube';

export type TickerSpeed = 'slow' | 'medium' | 'fast';

export type SyncProvider = 'firestore' | 'local' | 'firebase-rtdb' | 'rest-api';

export interface ContactPerson {
  id: string;
  name: string;
  phone: string;
}

export interface MosqueIdentity {
  name: string;
  subtitle: string;
  logoUrl: string; // URL atau data:image base64 terkompresi; kosong = fallback SVG kubah
  cityLabel: string;
  contacts: ContactPerson[];
}

export interface PrayerCoordinates {
  latitude: number;
  longitude: number;
  timezoneOffsetHours: number; // +7 untuk WIB (Asia/Jakarta)
  elevationMeters: number;
  fajrAngle: number; // Standar Kemenag RI: 20°
  ishaAngle: number; // Standar Kemenag RI: 18°
}

export interface PrayerOffsets {
  globalIhtiyat: number; // menit global (default Kemenag RI: +2)
  imsak: number;
  subuh: number;
  syuruq: number;
  dhuha: number;
  dzuhur: number;
  ashar: number;
  maghrib: number;
  isya: number;
}

export interface StateDurations {
  preAdzanMinutes: number; // default 5 menit sebelum adzan
  adzanMinutes: number; // default 2 menit
  prayerModeMinutes: number; // default 10 menit layar tenang
  iqamahMinutes: Record<ObligatoryPrayerKey, number>;
}

export interface HijriSettings {
  adjustmentDays: number; // -2 hingga +2 hari
  switchAtMaghrib: boolean; // pergantian hari Hijriah tepat saat Maghrib
}

export interface IslamicEventItem {
  id: string;
  title: string;
  subtitle: string;
  targetDate: string; // YYYY-MM-DD (WIB)
  active: boolean;
}

export interface IslamicEventsSettings {
  enabled: boolean;
  rotateSeconds: number;
  items: IslamicEventItem[];
}

export interface FridayOfficers {
  dateLabel: string;
  khatib: string;
  imam: string;
  muadzin: string;
  bilal: string;
  showOnSchedule: boolean;
}

export interface BaseSlide {
  id: string;
  type: SlideType;
  title: string;
  active: boolean;
  order: number;
  durationSeconds?: number; // opsional override durasi global
}

export interface PosterSlide extends BaseSlide {
  type: 'poster';
  subtitle: string;
  imageUrl: string;
  caption?: string;
}

export interface KajianSlide extends BaseSlide {
  type: 'kajian';
  speaker: string;
  scheduleLabel: string;
  location: string;
  notes?: string;
  backgroundUrl?: string;
}

export interface FinanceSlide extends BaseSlide {
  type: 'finance';
  periodLabel: string;
  openingBalance: number;
  income: number;
  expense: number;
  note?: string;
}

export interface DonationSlide extends BaseSlide {
  type: 'donation';
  programLabel: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  nmid?: string;
  qrisImageUrl?: string;
  note?: string;
}

export interface FridayOfficersSlide extends BaseSlide {
  type: 'friday-officers';
  note?: string;
}

export interface QuoteSlide extends BaseSlide {
  type: 'quote';
  arabicText: string;
  translation: string;
  source: string;
  categoryLabel?: string;
}

export interface YouTubeSlide extends BaseSlide {
  type: 'youtube';
  youtubeUrl: string;
  subtitle?: string;
  mute?: boolean;
  fallbackImageUrl?: string;
}

export type InfoSlide =
  | PosterSlide
  | KajianSlide
  | FinanceSlide
  | DonationSlide
  | FridayOfficersSlide
  | QuoteSlide
  | YouTubeSlide;

export interface TickerItem {
  id: string;
  text: string;
  active: boolean;
  priority: 'normal' | 'urgent';
}

export interface DisplaySettings {
  themeId: ThemeId;
  layoutId: TVLayoutId;
  slideDurationSeconds: number; // 5 - 30 detik
  tickerSpeed: TickerSpeed;
  antiBurnIn: boolean;
  autoDimNight: boolean;
  dimStartTime: string; // "22:00"
  dimEndTime: string; // "03:30"
  manualDimOverride: boolean;
  soundEnabled: boolean;
  showQrPairing: boolean;
  wakeLockEnabled: boolean;
}

export interface OverrideState {
  mode: OverrideMode;
  prayerKey: ObligatoryPrayerKey;
  triggeredAt: number; // epoch ms
  emergencyTitle: string;
  emergencyMessage: string;
}

export interface FirebaseRtdbConfig {
  databaseURL: string;
  authToken?: string;
  nodePath: string; // default "masjid_al_ikhlas/config"
}

export interface RestApiConfig {
  endpointUrl: string;
  apiKey?: string;
  pollIntervalSeconds: number;
}

export interface SyncConfig {
  provider: SyncProvider;
  firebase: FirebaseRtdbConfig;
  restApi: RestApiConfig;
}

export interface MosqueConfig {
  schemaVersion: number;
  updatedAt: number;
  adminPin: string;
  identity: MosqueIdentity;
  coordinates: PrayerCoordinates;
  offsets: PrayerOffsets;
  durations: StateDurations;
  hijri: HijriSettings;
  islamicEvents: IslamicEventsSettings;
  fridayOfficers: FridayOfficers;
  display: DisplaySettings;
  override: OverrideState;
  slides: InfoSlide[];
  ticker: TickerItem[];
  sync: SyncConfig;
}

export interface CalculatedPrayerTime {
  key: PrayerKey;
  label: string;
  arabicLabel: string;
  minutesFromMidnight: number;
  formattedTime: string; // "04:18"
  isObligatory: boolean;
  date: Date;
}

export interface ResolvedDisplayState {
  mode: TVDisplayMode;
  activePrayerKey: ObligatoryPrayerKey;
  nextPrayer: CalculatedPrayerTime;
  countdownSeconds: number;
  countdownFormatted: string; // "HH:MM:SS"
  phaseLabel: string;
  isManualOverride: boolean;
  isNightDim: boolean;
}

export interface SyncStatus {
  provider: SyncProvider;
  connected: boolean;
  lastSyncedAt: number | null;
  errorMessage: string | null;
}

export type AdminTabId = 'control' | 'slides' | 'ticker' | 'schedule' | 'settings';
