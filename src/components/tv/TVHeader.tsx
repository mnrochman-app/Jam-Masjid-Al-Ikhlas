import { Cloud, HardDrive, WifiOff } from 'lucide-react';
import type { TVThemePalette } from '../../data/themes';
import type { MosqueIdentity, SyncStatus } from '../../types/mosque';
import { MosqueLogo } from './MosqueLogo';

interface TVHeaderProps {
  identity: MosqueIdentity;
  theme: TVThemePalette;
  clockHHMMSS: string;
  gregorianDate: string;
  hijriDate: string;
  syncStatus: SyncStatus;
  compact?: boolean;
}

export function TVHeader({
  identity,
  theme,
  clockHHMMSS,
  gregorianDate,
  hijriDate,
  syncStatus,
  compact = false,
}: TVHeaderProps) {
  const isCloud = syncStatus.provider !== 'local';
  const syncLabel = !syncStatus.connected
    ? 'Offline'
    : isCloud
      ? syncStatus.provider === 'firebase-rtdb'
        ? 'Cloud'
        : 'API'
      : 'Lokal';

  return (
    <header
      className={`relative z-10 flex items-center justify-between gap-6 border-b px-6 lg:px-8 ${
        compact ? 'py-3' : 'py-4'
      }`}
      style={{
        backgroundColor: theme.surfaceStrong,
        borderColor: theme.surfaceBorder,
      }}
    >
      {/* Identitas Masjid */}
      <div className="flex min-w-0 items-center gap-4">
        <MosqueLogo
          logoUrl={identity.logoUrl}
          mosqueName={identity.name}
          accentColor={theme.accent}
          sizeClass={compact ? 'h-11 w-11' : 'h-14 w-14'}
        />
        <div className="min-w-0">
          <h1
            className={`truncate font-semibold tracking-tight ${
              compact ? 'text-xl lg:text-2xl' : 'text-2xl lg:text-3xl'
            }`}
            style={{ color: theme.textPrimary }}
          >
            {identity.name}
          </h1>
          <p
            className="truncate text-sm lg:text-[15px]"
            style={{ color: theme.textSecondary }}
          >
            {identity.subtitle}
          </p>
        </div>
      </div>

      {/* Jam Digital & Tanggal Masehi/Hijriah */}
      <div className="flex shrink-0 items-center gap-6 lg:gap-8">
        <div className="hidden text-right sm:block">
          <div
            className="text-base font-medium lg:text-lg"
            style={{ color: theme.textPrimary }}
          >
            {gregorianDate}
          </div>
          <div
            className="flex items-center justify-end gap-2 text-sm lg:text-[15px]"
            style={{ color: theme.accentBright }}
          >
            <span>{hijriDate}</span>
            <span aria-hidden="true" style={{ color: theme.textMuted }}>
              ·
            </span>
            <span
              className="inline-flex items-center gap-1.5 text-xs font-medium"
              style={{
                color: !syncStatus.connected ? '#FCA5A5' : theme.textMuted,
              }}
              title={syncStatus.errorMessage || `Mode sinkronisasi: ${syncLabel}`}
            >
              {!syncStatus.connected ? (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : isCloud ? (
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{syncLabel}</span>
            </span>
          </div>
        </div>

        <div
          className="h-10 w-px hidden sm:block"
          style={{ backgroundColor: theme.surfaceBorder }}
          aria-hidden="true"
        />

        <div className="text-right">
          <div
            className={`font-bold leading-none tracking-tight tabular-nums ${
              compact ? 'text-3xl lg:text-4xl' : 'text-4xl lg:text-5xl'
            }`}
            style={{ color: theme.textPrimary }}
            data-testid="tv-clock"
          >
            {clockHHMMSS}
          </div>
          <div
            className="mt-1 text-xs font-medium tracking-wider"
            style={{ color: theme.accent }}
          >
            {identity.cityLabel || 'WIB'}
          </div>
        </div>
      </div>
    </header>
  );
}
