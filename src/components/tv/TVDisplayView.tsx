import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Cloud, HardDrive, Maximize2, Minimize2, Settings2, WifiOff } from 'lucide-react';
import { TV_THEMES } from '../../data/themes';
import { useWakeLock } from '../../hooks/useWakeLock';
import type { MosqueConfig, SyncStatus, TVDisplayMode } from '../../types/mosque';
import { resolveDisplayState } from '../../utils/displayState';
import { getAdminPairingUrl, playAlertChime } from '../../utils/formatters';
import { formatIndonesianDate, getActiveHijriDate } from '../../utils/hijriDate';
import { getTodayPrayerSchedule } from '../../utils/prayerTimes';
import { InfoSlider } from './InfoSlider';
import { IslamicPatternBg } from './IslamicPatternBg';
import { MosqueLogo } from './MosqueLogo';
import { PrayerSchedulePanel } from './PrayerSchedulePanel';
import { RunningTicker } from './RunningTicker';
import { TVHeader } from './TVHeader';
import { TVStateOverlays } from './TVStateOverlays';

interface TVDisplayViewProps {
  config: MosqueConfig;
  syncStatus: SyncStatus;
  onOpenAdmin: () => void;
}

const BURN_IN_SHIFTS: Array<[number, number]> = [
  [0, 0],
  [2, 1],
  [-2, 1],
  [-1, -2],
  [2, -1],
];

export function TVDisplayView({ config, syncStatus, onOpenAdmin }: TVDisplayViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [shiftIdx, setShiftIdx] = useState(0);
  const [showQuickBtn, setShowQuickBtn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const prevModeRef = useRef<TVDisplayMode>('normal');

  const theme = TV_THEMES[config.display.themeId] ?? TV_THEMES['bright-emerald'];
  useWakeLock(config.display.wakeLockEnabled);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!config.display.antiBurnIn) {
      setShiftIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setShiftIdx((prev) => (prev + 1) % BURN_IN_SHIFTS.length);
    }, 45_000);
    return () => window.clearInterval(id);
  }, [config.display.antiBurnIn]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        onOpenAdmin();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenAdmin]);

  const schedule = useMemo(
    () => getTodayPrayerSchedule(now, config.coordinates, config.offsets),
    [
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      config.coordinates,
      config.offsets,
    ]
  );

  const dateInfo = useMemo(
    () => formatIndonesianDate(now, config.coordinates.timezoneOffsetHours),
    [now, config.coordinates.timezoneOffsetHours]
  );

  const maghribMinutes = useMemo(
    () => schedule.find((p) => p.key === 'maghrib')?.minutesFromMidnight ?? 18 * 60,
    [schedule]
  );

  const hijriInfo = useMemo(
    () =>
      getActiveHijriDate(
        now,
        config.coordinates.timezoneOffsetHours,
        config.hijri.adjustmentDays,
        config.hijri.switchAtMaghrib,
        maghribMinutes
      ),
    [now, config.coordinates.timezoneOffsetHours, config.hijri, maghribMinutes]
  );

  const resolvedState = useMemo(
    () =>
      resolveDisplayState(
        now,
        config.coordinates.timezoneOffsetHours,
        schedule,
        config.durations,
        config.display,
        config.override
      ),
    [now, config.coordinates.timezoneOffsetHours, schedule, config.durations, config.display, config.override]
  );

  useEffect(() => {
    const prev = prevModeRef.current;
    const next = resolvedState.mode;
    prevModeRef.current = next;
    if (!config.display.soundEnabled || prev === next) return;

    if (next === 'pre-adzan') {
      playAlertChime('pre-adzan');
    } else if (next === 'adzan') {
      playAlertChime('adzan');
    } else if (next === 'iqamah') {
      playAlertChime('iqamah');
    }
  }, [resolvedState.mode, config.display.soundEnabled]);

  const [shiftX, shiftY] = config.display.antiBurnIn ? BURN_IN_SHIFTS[shiftIdx] : [0, 0];
  const pairingUrl = useMemo(() => getAdminPairingUrl(), []);
  const isSplitShowcase = config.display.layoutId === 'syiarhub-split';
  const isBottomBar = config.display.layoutId === 'bottom-bar';
  const isPreAdzan = resolvedState.mode === 'pre-adzan';

  const isCloud = syncStatus.provider !== 'local';
  const syncLabel = !syncStatus.connected
    ? 'Offline'
    : syncStatus.provider === 'firestore'
      ? 'Live'
      : syncStatus.provider === 'firebase-rtdb'
        ? 'Cloud'
        : syncStatus.provider === 'rest-api'
          ? 'API'
          : 'Lokal';

  return (
    <div
      className="group relative flex h-screen w-screen flex-col overflow-hidden select-none"
      style={{ background: theme.bgGradient }}
      data-tv-mode={resolvedState.mode}
      data-tv-layout={config.display.layoutId}
      onMouseEnter={() => setShowQuickBtn(true)}
      onMouseLeave={() => setShowQuickBtn(false)}
      onTouchStart={() => setShowQuickBtn(true)}
    >
      <IslamicPatternBg strokeColor={theme.patternStroke} />

      <div
        className="relative z-10 flex h-full w-full flex-col transition-transform duration-1000 ease-out"
        style={{ transform: `translate3d(${shiftX}px, ${shiftY}px, 0)` }}
      >
        {/* LAYOUT 1 (BARU): Split Showcase ala Video Referensi */}
        {isSplitShowcase ? (
          <>
            <main className="relative z-10 grid min-h-0 flex-1 grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-[360px_1fr] lg:gap-4 lg:p-4 xl:grid-cols-[390px_1fr]">
              {/* Kolom Kiri Simetris: Logo & Identitas, Jam Digital & Kalender, serta Countdown Sholat */}
              <div
                className="relative flex min-h-0 flex-col items-center justify-between overflow-hidden rounded-2xl border px-6 py-5 text-center shadow-md backdrop-blur-md lg:px-7 lg:py-5"
                style={{
                  background: theme.isLight
                    ? 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(236,249,245,0.94) 55%, rgba(253,247,232,0.90) 100%)'
                    : theme.surfaceStrong,
                  borderColor: theme.surfaceBorder,
                }}
                data-testid="tv-sidebar"
              >
                {/* Aksen garis tipis simetris di tepi atas kartu */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 top-0 h-[3px] rounded-b-full"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${theme.accent} 50%, transparent 100%)`,
                  }}
                />

                {/* 1. Identitas Masjid (Logo, Nama, Alamat — terpusat simetris) */}
                <div className="flex w-full flex-col items-center">
                  <div
                    className="rounded-2xl p-1 shadow-sm"
                    style={{
                      backgroundColor: theme.isLight ? 'rgba(20, 73, 53, 0.08)' : 'rgba(255,255,255,0.06)',
                    }}
                  >
                    <MosqueLogo
                      logoUrl={config.identity.logoUrl}
                      mosqueName={config.identity.name}
                      accentColor={theme.accent}
                      sizeClass="h-14 w-14 lg:h-16 lg:w-16"
                    />
                  </div>
                  <h1
                    className="mt-2.5 text-2xl font-bold leading-tight tracking-tight lg:text-[26px]"
                    style={{ color: theme.accent }}
                  >
                    {config.identity.name}
                  </h1>
                  <p
                    className="mt-0.5 max-w-[270px] text-xs font-medium leading-snug lg:text-[13px]"
                    style={{ color: theme.textMuted }}
                  >
                    {config.identity.subtitle}
                  </p>
                </div>

                {/* Pemisah ornamen ketupat halus */}
                <div className="flex w-full items-center gap-3 px-1" aria-hidden="true">
                  <div
                    className="h-px flex-1"
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${theme.accent}75 100%)`,
                    }}
                  />
                  <span
                    className="h-2 w-2 rotate-45 border"
                    style={{ borderColor: `${theme.accent}B0`, backgroundColor: theme.accentSoft }}
                  />
                  <div
                    className="h-px flex-1"
                    style={{
                      background: `linear-gradient(90deg, ${theme.accent}75 0%, transparent 100%)`,
                    }}
                  />
                </div>

                {/* 2. Jam Digital & Kalender (Masehi + Hijriah) */}
                <div className="flex w-full flex-col items-center justify-center">
                  <div
                    className="text-[60px] font-bold leading-none tracking-tight tabular-nums xl:text-[68px]"
                    style={{ color: theme.clockColor }}
                    data-testid="tv-clock"
                  >
                    {dateInfo.clockHHMMSS}
                  </div>
                  <div
                    className="mt-2.5 text-lg font-semibold leading-tight lg:text-xl"
                    style={{ color: theme.textPrimary }}
                  >
                    {dateInfo.fullDate}
                  </div>
                  <div
                    className="mt-1 text-base font-semibold leading-tight lg:text-[17px]"
                    style={{ color: theme.accent }}
                  >
                    {hijriInfo.formatted}
                  </div>
                  <div
                    className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium lg:text-xs"
                    style={{ color: !syncStatus.connected ? '#DC2626' : theme.textMuted }}
                  >
                    <span>{config.identity.cityLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      {!syncStatus.connected ? (
                        <WifiOff className="h-3 w-3" aria-hidden="true" />
                      ) : isCloud ? (
                        <Cloud className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <HardDrive className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{syncLabel}</span>
                    </span>
                  </div>
                </div>

                {/* Pemisah ornamen ketupat halus */}
                <div className="flex w-full items-center gap-3 px-1" aria-hidden="true">
                  <div
                    className="h-px flex-1"
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${theme.accent}75 100%)`,
                    }}
                  />
                  <span
                    className="h-2 w-2 rotate-45 border"
                    style={{ borderColor: `${theme.accent}B0`, backgroundColor: theme.accentSoft }}
                  />
                  <div
                    className="h-px flex-1"
                    style={{
                      background: `linear-gradient(90deg, ${theme.accent}75 0%, transparent 100%)`,
                    }}
                  />
                </div>

                {/* 3. Kartu Countdown Menuju Waktu Sholat Berikutnya */}
                <div
                  className={`flex w-full flex-col items-center justify-center rounded-2xl border px-5 py-3.5 ${
                    isPreAdzan ? 'animate-soft-pulse' : ''
                  }`}
                  style={{
                    backgroundColor: isPreAdzan ? 'rgba(245, 158, 11, 0.14)' : theme.accentSoft,
                    borderColor: isPreAdzan ? '#F59E0B' : `${theme.accent}3D`,
                  }}
                  data-testid="tv-countdown"
                >
                  <span
                    className="text-[11px] font-semibold uppercase tracking-[0.16em] lg:text-xs"
                    style={{ color: isPreAdzan ? '#B45309' : theme.accent }}
                  >
                    {resolvedState.phaseLabel}
                  </span>
                  <span
                    className="mt-1.5 text-3xl font-bold leading-none tracking-tight tabular-nums lg:text-[36px]"
                    style={{ color: isPreAdzan ? '#92400E' : theme.clockColor }}
                  >
                    {resolvedState.countdownFormatted}
                  </span>
                  <span
                    className="mt-1.5 text-xs font-medium tabular-nums lg:text-[13px]"
                    style={{ color: theme.textSecondary }}
                  >
                    Pukul {resolvedState.nextPrayer.formattedTime} WIB
                  </span>
                </div>
              </div>

              {/* Kolom Kanan: Slider Utama (Poster / Kajian / Keuangan / Infaq / Hadits / YouTube) */}
              <div className="relative min-h-0">
                <InfoSlider
                  slides={config.slides}
                  globalDurationSeconds={config.display.slideDurationSeconds}
                  fridayOfficers={config.fridayOfficers}
                  contacts={config.identity.contacts}
                  theme={theme}
                  mosqueName={config.identity.name}
                />

                {config.display.showQrPairing && (
                  <div
                    className="pointer-events-auto absolute right-4 top-4 z-20 hidden items-center gap-2.5 rounded-xl border p-2 backdrop-blur-md xl:flex"
                    style={{
                      backgroundColor: theme.isLight
                        ? 'rgba(255, 255, 255, 0.90)'
                        : 'rgba(4, 18, 15, 0.78)',
                      borderColor: theme.surfaceBorder,
                    }}
                  >
                    <div className="rounded-md bg-white p-1 shadow-sm">
                      <QRCodeSVG value={pairingUrl} size={46} level="M" />
                    </div>
                    <div className="pr-1.5 text-left">
                      <div
                        className="text-[11px] font-semibold"
                        style={{ color: theme.isLight ? '#0F172A' : '#FFFFFF' }}
                      >
                        Remote HP
                      </div>
                      <div
                        className="text-[10px]"
                        style={{ color: theme.isLight ? '#475569' : '#CBD5E1' }}
                      >
                        Scan #/admin
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </main>

            {/* Bar Horizontal 8 Waktu Sholat di Bawah */}
            <PrayerSchedulePanel
              schedule={schedule}
              resolvedState={resolvedState}
              theme={theme}
              layout="bottom-bar"
              isFriday={dateInfo.isFriday}
              fridayOfficers={config.fridayOfficers}
            />

            <RunningTicker
              items={config.ticker}
              speed={config.display.tickerSpeed}
              theme={theme}
              brandLabel={config.identity.name}
            />
          </>
        ) : (
          <>
            <TVHeader
              identity={config.identity}
              theme={theme}
              clockHHMMSS={dateInfo.clockHHMMSS}
              gregorianDate={dateInfo.fullDate}
              hijriDate={hijriInfo.formatted}
              syncStatus={syncStatus}
              compact={isBottomBar}
            />

            {isBottomBar ? (
              <>
                <main className="relative z-10 grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-[1fr_260px] lg:gap-5 lg:p-6">
                  <div className="min-h-0">
                    <InfoSlider
                      slides={config.slides}
                      globalDurationSeconds={config.display.slideDurationSeconds}
                      fridayOfficers={config.fridayOfficers}
                      contacts={config.identity.contacts}
                      theme={theme}
                      mosqueName={config.identity.name}
                    />
                  </div>

                  <div className="hidden flex-col justify-between gap-4 lg:flex">
                    <div
                      className={`flex flex-1 flex-col items-center justify-center rounded-2xl border p-5 text-center ${
                        isPreAdzan ? 'animate-soft-pulse' : ''
                      }`}
                      style={{
                        backgroundColor: isPreAdzan ? 'rgba(217,119,6,0.2)' : theme.surface,
                        borderColor: isPreAdzan ? '#F59E0B' : theme.surfaceBorder,
                      }}
                    >
                      <span
                        className="text-sm font-semibold tracking-wider"
                        style={{ color: isPreAdzan ? '#FDE68A' : theme.accentBright }}
                      >
                        {resolvedState.phaseLabel}
                      </span>
                      <span
                        className="mt-3 text-4xl font-bold leading-none tabular-nums"
                        style={{ color: theme.textPrimary }}
                        data-testid="tv-countdown"
                      >
                        {resolvedState.countdownFormatted}
                      </span>
                      <span
                        className="mt-3 text-sm"
                        style={{ color: theme.textMuted }}
                      >
                        Pukul {resolvedState.nextPrayer.formattedTime} WIB
                      </span>
                    </div>

                    {dateInfo.isFriday && config.fridayOfficers.showOnSchedule && (
                      <div
                        className="rounded-2xl border p-4 text-xs"
                        style={{
                          backgroundColor: theme.surface,
                          borderColor: theme.surfaceBorder,
                        }}
                      >
                        <div className="font-semibold" style={{ color: theme.accentBright }}>
                          Petugas Jum&apos;at
                        </div>
                        <div className="mt-1.5 space-y-1" style={{ color: theme.textSecondary }}>
                          <div className="truncate">Khatib: {config.fridayOfficers.khatib}</div>
                          <div className="truncate">Imam: {config.fridayOfficers.imam}</div>
                          <div className="truncate">Muadzin: {config.fridayOfficers.muadzin}</div>
                        </div>
                      </div>
                    )}

                    {config.display.showQrPairing && (
                      <div
                        className="flex items-center gap-3 rounded-2xl border p-3.5"
                        style={{
                          backgroundColor: theme.surfaceStrong,
                          borderColor: theme.surfaceBorder,
                        }}
                      >
                        <div className="shrink-0 rounded-lg bg-white p-1.5">
                          <QRCodeSVG value={pairingUrl} size={60} level="M" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold" style={{ color: theme.textPrimary }}>
                            Remote Admin
                          </div>
                          <div className="mt-0.5 text-[11px] leading-snug" style={{ color: theme.textMuted }}>
                            Scan untuk kendali via HP pengurus
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </main>

                <PrayerSchedulePanel
                  schedule={schedule}
                  resolvedState={resolvedState}
                  theme={theme}
                  layout="bottom-bar"
                  isFriday={dateInfo.isFriday}
                  fridayOfficers={config.fridayOfficers}
                />
              </>
            ) : (
              <main className="relative z-10 grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-[360px_1fr] lg:gap-5 lg:p-6">
                <div className="min-h-0">
                  <PrayerSchedulePanel
                    schedule={schedule}
                    resolvedState={resolvedState}
                    theme={theme}
                    layout="side-panel"
                    isFriday={dateInfo.isFriday}
                    fridayOfficers={config.fridayOfficers}
                  />
                </div>

                <div className="relative min-h-0">
                  <InfoSlider
                    slides={config.slides}
                    globalDurationSeconds={config.display.slideDurationSeconds}
                    fridayOfficers={config.fridayOfficers}
                    contacts={config.identity.contacts}
                    theme={theme}
                    mosqueName={config.identity.name}
                  />

                  {config.display.showQrPairing && (
                    <div
                      className="pointer-events-auto absolute right-4 top-4 z-20 hidden items-center gap-2.5 rounded-xl border p-2 backdrop-blur-md xl:flex"
                      style={{
                        backgroundColor: theme.isLight
                          ? 'rgba(255,255,255,0.90)'
                          : 'rgba(4, 18, 15, 0.78)',
                        borderColor: theme.surfaceBorder,
                      }}
                    >
                      <div className="rounded-md bg-white p-1">
                        <QRCodeSVG value={pairingUrl} size={46} level="M" />
                      </div>
                      <div className="pr-1.5 text-left">
                        <div
                          className="text-[11px] font-semibold"
                          style={{ color: theme.isLight ? '#0F172A' : '#FFFFFF' }}
                        >
                          Remote HP
                        </div>
                        <div
                          className="text-[10px]"
                          style={{ color: theme.isLight ? '#475569' : '#CBD5E1' }}
                        >
                          Scan #/admin
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </main>
            )}

            <RunningTicker
              items={config.ticker}
              speed={config.display.tickerSpeed}
              theme={theme}
            />
          </>
        )}
      </div>

      {/* Overlay Mode Adzan / Iqamah / Sholat / Darurat */}
      <TVStateOverlays
        resolvedState={resolvedState}
        clockHHMMSS={dateInfo.clockHHMMSS}
        fullDate={dateInfo.fullDate}
        hijriDate={hijriInfo.formatted}
        mosqueName={config.identity.name}
        isFriday={dateInfo.isFriday}
        override={config.override}
        theme={theme}
      />

      {/* Lapisan Redup Malam */}
      {resolvedState.isNightDim && resolvedState.mode !== 'sholat' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-black/55 transition-opacity duration-700"
        />
      )}

      {/* Bilah akses cepat diskret untuk Smart TV: Layar Penuh (F) & Remote Admin (A) */}
      <div
        className={`fixed left-1/2 top-3.5 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-full border p-1 backdrop-blur-md transition-opacity duration-200 focus-within:opacity-100 ${
          showQuickBtn ? 'opacity-95' : 'opacity-0 hover:opacity-100'
        }`}
        style={{
          backgroundColor: theme.isLight ? 'rgba(15, 23, 42, 0.88)' : 'rgba(6, 26, 22, 0.9)',
          borderColor: 'rgba(255,255,255,0.18)',
          color: '#FFFFFF',
        }}
      >
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Keluar Layar Penuh (F)' : 'Mode Layar Penuh (F)'}
          title={isFullscreen ? 'Keluar Layar Penuh (Pintasan: F)' : 'Layar Penuh Smart TV (Pintasan: F)'}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            {isFullscreen ? 'Normal (F)' : 'Layar Penuh (F)'}
          </span>
        </button>

        <span className="h-4 w-px bg-white/20" aria-hidden="true" />

        <button
          type="button"
          onClick={onOpenAdmin}
          aria-label="Buka Panel Remote Control Admin (Pintasan: A)"
          title="Buka Remote Admin (Pintasan keyboard: A)"
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="whitespace-nowrap">Remote Admin (A)</span>
        </button>
      </div>
    </div>
  );
}
