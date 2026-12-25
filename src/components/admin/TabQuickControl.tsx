import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Monitor,
  Moon,
  QrCode,
  Radio,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MosqueConfig, ObligatoryPrayerKey, OverrideMode } from '../../types/mosque';
import { playAlertChime } from '../../utils/formatters';
import { getTodayPrayerSchedule } from '../../utils/prayerTimes';
import { SectionCard, ToggleRow } from './AdminUiPrimitives';

interface TabQuickControlProps {
  config: MosqueConfig;
  onUpdate: (updater: (prev: MosqueConfig) => MosqueConfig) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const MODE_LABELS: Record<OverrideMode, string> = {
  auto: 'Otomatis',
  normal: 'Normal',
  adzan: 'Uji Adzan',
  iqamah: 'Uji Iqamah',
  sholat: 'Mode Sholat',
  emergency: 'Siaran Darurat',
};

const PRAYER_OPTIONS: Array<{ key: ObligatoryPrayerKey; label: string }> = [
  { key: 'subuh', label: 'Subuh' },
  { key: 'dzuhur', label: 'Dzuhur' },
  { key: 'ashar', label: 'Ashar' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isya', label: 'Isya' },
];

export function TabQuickControl({ config, onUpdate, onNotify }: TabQuickControlProps) {
  const [emergencyTitle, setEmergencyTitle] = useState(config.override.emergencyTitle);
  const [emergencyMessage, setEmergencyMessage] = useState(config.override.emergencyMessage);

  const todaySchedule = useMemo(
    () => getTodayPrayerSchedule(new Date(), config.coordinates, config.offsets),
    [config.coordinates, config.offsets]
  );

  const activeMode = config.override.mode;

  const setOverrideMode = async (mode: OverrideMode) => {
    await onUpdate((prev) => ({
      ...prev,
      override: {
        ...prev.override,
        mode,
        triggeredAt: Date.now(),
      },
    }));
    onNotify(`Layar TV beralih ke: ${MODE_LABELS[mode]}`);
  };

  const broadcastEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emergencyMessage.trim()) {
      onNotify('Isi pesan darurat terlebih dahulu.', 'error');
      return;
    }
    await onUpdate((prev) => ({
      ...prev,
      override: {
        ...prev.override,
        mode: 'emergency',
        emergencyTitle: emergencyTitle.trim() || 'Pengumuman Penting',
        emergencyMessage: emergencyMessage.trim(),
        triggeredAt: Date.now(),
      },
    }));
    onNotify('Pesan darurat disiarkan ke layar TV.', 'info');
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      {/* Status TV & Tombol Uji Mode */}
      <div className="flex flex-col gap-4">
        <SectionCard
          title="Kontrol State Layar TV"
          description="Uji tampilan Adzan, Iqamah, atau Mode Sholat secara instan."
          action={
            <span className="whitespace-nowrap text-xs font-medium text-[#F3D06B]">
              {MODE_LABELS[activeMode]}
            </span>
          }
        >
          <div className="mb-4 rounded-xl border border-emerald-200/15 bg-[#051814] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                <Monitor className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                <span>{config.identity.name}</span>
              </div>
              <span className="whitespace-nowrap text-xs text-slate-400">
                {config.display.layoutId === 'syiarhub-split'
                  ? 'Split Showcase'
                  : config.display.layoutId === 'side-panel'
                    ? 'Panel Sisi'
                    : 'Bar Horizontal'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span>Status: {MODE_LABELS[activeMode]}</span>
              <span aria-hidden="true">·</span>
              <span>Slide aktif: {config.slides.filter((s) => s.active).length}</span>
              <span aria-hidden="true">·</span>
              <span>Ticker: {config.ticker.filter((t) => t.active).length}</span>
            </div>
          </div>

          <label className="mb-2 block text-xs font-medium text-slate-300" htmlFor="test-prayer-key">
            Target waktu sholat saat uji mode:
          </label>
          <select
            id="test-prayer-key"
            value={config.override.prayerKey}
            onChange={(e) =>
              void onUpdate((prev) => ({
                ...prev,
                override: { ...prev.override, prayerKey: e.target.value as ObligatoryPrayerKey },
              }))
            }
            className="mb-4 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          >
            {PRAYER_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2.5">
            {(['normal', 'adzan', 'iqamah', 'sholat'] as OverrideMode[]).map((mode) => {
              const isSelected = activeMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => void setOverrideMode(mode)}
                  className={`min-h-[48px] whitespace-nowrap rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                    isSelected
                      ? 'border-[#F3D06B] bg-[#D4AF37] text-[#071F1A]'
                      : 'border-white/12 bg-white/[0.04] text-slate-100 hover:bg-white/10'
                  }`}
                >
                  {MODE_LABELS[mode]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void setOverrideMode('auto')}
            className={`mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border text-sm font-medium transition-colors ${
              activeMode === 'auto'
                ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200'
                : 'border-white/15 bg-transparent text-slate-200 hover:bg-white/5'
            }`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Kembalikan ke Mode Otomatis</span>
          </button>
        </SectionCard>

        <SectionCard
          title="Jadwal Sholat Hari Ini"
          description={`${config.identity.cityLabel} · Standar Kemenag RI`}
        >
          <div className="grid grid-cols-4 gap-2 text-center">
            {todaySchedule.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-white/8 bg-[#051814] px-2 py-2.5"
              >
                <div className="text-[11px] text-slate-400">{item.label}</div>
                <div className="mt-0.5 text-sm font-bold text-[#F3D06B] tabular-nums">
                  {item.formattedTime}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Siaran Pesan Darurat & Toggle Cepat */}
      <div className="flex flex-col gap-4">
        <SectionCard
          title="Siaran Pengumuman Darurat"
          description="Menampilkan pesan layar penuh instan di TV untuk informasi mendesak."
        >
          <form onSubmit={(e) => void broadcastEmergency(e)} className="space-y-3">
            <div>
              <label htmlFor="emg-title" className="mb-1 block text-xs font-medium text-slate-300">
                Judul Pengumuman
              </label>
              <input
                id="emg-title"
                type="text"
                value={emergencyTitle}
                onChange={(e) => setEmergencyTitle(e.target.value)}
                placeholder="Contoh: Pengumuman Penting"
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="emg-message" className="mb-1 block text-xs font-medium text-slate-300">
                Isi Pesan
              </label>
              <textarea
                id="emg-message"
                rows={3}
                value={emergencyMessage}
                onChange={(e) => setEmergencyMessage(e.target.value)}
                placeholder="Tulis informasi yang harus segera tampil di layar TV..."
                className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div className="flex gap-2.5">
              <button
                type="submit"
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                <Radio className="h-4 w-4" aria-hidden="true" />
                <span>Siarkan ke TV</span>
              </button>
              {activeMode === 'emergency' && (
                <button
                  type="button"
                  onClick={() => void setOverrideMode('auto')}
                  className="min-h-[46px] rounded-xl border border-white/15 px-4 text-sm font-medium text-white hover:bg-white/10"
                >
                  Hentikan
                </button>
              )}
            </div>
          </form>
        </SectionCard>

        <SectionCard title="Saklar Cepat Layar">
          <div className="divide-y divide-white/8">
            <ToggleRow
              label="Mode Redup Malam Manual"
              description="Redupkan kecerahan layar TV segera tanpa menunggu jadwal."
              checked={config.display.manualDimOverride}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: { ...prev.display, manualDimOverride: next },
                })).then(() =>
                  onNotify(next ? 'Layar TV diredupkan.' : 'Kecerahan layar TV kembali normal.')
                )
              }
            />
            <ToggleRow
              label="Suara Peringatan (Beep/Chime)"
              description="Putar nada lembut saat menjelang adzan dan iqamah."
              checked={config.display.soundEnabled}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: { ...prev.display, soundEnabled: next },
                })).then(() => {
                  if (next) playAlertChime('pre-adzan');
                  onNotify(next ? 'Suara peringatan diaktifkan.' : 'Suara peringatan dibisukan.');
                })
              }
            />
            <ToggleRow
              label="Tampilkan QR Code Pairing di TV"
              description="Memudahkan pengurus memindai alamat remote #/admin dari layar TV."
              checked={config.display.showQrPairing}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: { ...prev.display, showQrPairing: next },
                })).then(() =>
                  onNotify(next ? 'QR Code ditampilkan di TV.' : 'QR Code disembunyikan.')
                )
              }
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            {config.display.manualDimOverride ? (
              <Moon className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            ) : config.display.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            )}
            <span>Semua perubahan langsung tersinkronisasi ke tab Layar TV.</span>
            {config.display.showQrPairing && (
              <QrCode className="ml-auto h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
            )}
            {activeMode === 'emergency' && (
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
