import { useMemo } from 'react';
import type {
  MosqueConfig,
  ObligatoryPrayerKey,
  PrayerKey,
} from '../../types/mosque';
import { getActiveHijriDate } from '../../utils/hijriDate';
import { getTodayPrayerSchedule } from '../../utils/prayerTimes';
import { SectionCard, ToggleRow } from './AdminUiPrimitives';

interface TabScheduleProps {
  config: MosqueConfig;
  onUpdate: (updater: (prev: MosqueConfig) => MosqueConfig) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const OFFSET_KEYS: Array<{ key: PrayerKey; label: string }> = [
  { key: 'imsak', label: 'Imsak' },
  { key: 'subuh', label: 'Subuh' },
  { key: 'syuruq', label: 'Syuruq' },
  { key: 'dhuha', label: 'Dhuha' },
  { key: 'dzuhur', label: 'Dzuhur' },
  { key: 'ashar', label: 'Ashar' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isya', label: 'Isya' },
];

const IQAMAH_KEYS: Array<{ key: ObligatoryPrayerKey; label: string }> = [
  { key: 'subuh', label: 'Subuh' },
  { key: 'dzuhur', label: 'Dzuhur' },
  { key: 'ashar', label: 'Ashar' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isya', label: 'Isya' },
];

export function TabSchedule({ config, onUpdate, onNotify }: TabScheduleProps) {
  const previewSchedule = useMemo(
    () => getTodayPrayerSchedule(new Date(), config.coordinates, config.offsets),
    [config.coordinates, config.offsets]
  );

  const maghribMinutes =
    previewSchedule.find((p) => p.key === 'maghrib')?.minutesFromMidnight ?? 18 * 60;

  const hijriPreview = useMemo(
    () =>
      getActiveHijriDate(
        new Date(),
        config.coordinates.timezoneOffsetHours,
        config.hijri.adjustmentDays,
        config.hijri.switchAtMaghrib,
        maghribMinutes
      ),
    [config.coordinates.timezoneOffsetHours, config.hijri, maghribMinutes]
  );

  const inputClass =
    'min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051814] px-3 text-sm text-white tabular-nums focus:border-[#D4AF37] focus:outline-none';

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Pratinjau Jadwal & Koordinat */}
      <div className="space-y-4">
        <SectionCard
          title="Koordinat & Standar Hisab"
          description="Default wilayah Taman Alamanda, Tambun Utara, Bekasi (Kemenag RI: Subuh 20°, Isya 18°)."
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="coord-lat" className="mb-1 block text-xs text-slate-300">
                Latitude
              </label>
              <input
                id="coord-lat"
                type="number"
                step="0.0001"
                value={config.coordinates.latitude}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    coordinates: {
                      ...prev.coordinates,
                      latitude: Number(e.target.value),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="coord-lng" className="mb-1 block text-xs text-slate-300">
                Longitude
              </label>
              <input
                id="coord-lng"
                type="number"
                step="0.0001"
                value={config.coordinates.longitude}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    coordinates: {
                      ...prev.coordinates,
                      longitude: Number(e.target.value),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="coord-ihtiyat" className="mb-1 block text-xs text-slate-300">
                Ihtiyat Global (mnt)
              </label>
              <input
                id="coord-ihtiyat"
                type="number"
                min={-5}
                max={10}
                value={config.offsets.globalIhtiyat}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    offsets: {
                      ...prev.offsets,
                      globalIhtiyat: Math.max(-5, Math.min(10, Number(e.target.value) || 0)),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="coord-elev" className="mb-1 block text-xs text-slate-300">
                Elevasi (mdpl)
              </label>
              <input
                id="coord-elev"
                type="number"
                min={0}
                max={3000}
                value={config.coordinates.elevationMeters}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    coordinates: {
                      ...prev.coordinates,
                      elevationMeters: Math.max(0, Number(e.target.value) || 0),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/10 pt-4 text-center">
            {previewSchedule.map((item) => (
              <div
                key={item.key}
                className="rounded-lg border border-white/8 bg-[#051814] py-2"
              >
                <div className="text-[11px] text-slate-400">{item.label}</div>
                <div className="mt-0.5 text-sm font-bold text-[#F3D06B] tabular-nums">
                  {item.formattedTime}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Koreksi Offset per Waktu (-15 s.d. +15 mnt)"
          description="Menyesuaikan hasil hisab dengan jadwal resmi setempat bila ada selisih kecil."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {OFFSET_KEYS.map((item) => (
              <div key={item.key}>
                <label
                  htmlFor={`offset-${item.key}`}
                  className="mb-1 block text-xs text-slate-300"
                >
                  {item.label}
                </label>
                <input
                  id={`offset-${item.key}`}
                  type="number"
                  min={-15}
                  max={15}
                  value={config.offsets[item.key]}
                  onChange={(e) =>
                    void onUpdate((prev) => ({
                      ...prev,
                      offsets: {
                        ...prev.offsets,
                        [item.key]: Math.max(-15, Math.min(15, Number(e.target.value) || 0)),
                      },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Durasi Iqamah, Hijriah, dan Petugas Jum'at */}
      <div className="space-y-4">
        <SectionCard
          title="Durasi Siklus Otomatis & Iqamah"
          description="Atur jeda menjelang adzan, adzan, iqamah per sholat, dan layar tenang mode sholat."
        >
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="dur-pre" className="mb-1 block text-xs text-slate-300">
                Pra-Adzan (mnt)
              </label>
              <input
                id="dur-pre"
                type="number"
                min={1}
                max={15}
                value={config.durations.preAdzanMinutes}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    durations: {
                      ...prev.durations,
                      preAdzanMinutes: Math.max(1, Math.min(15, Number(e.target.value) || 5)),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="dur-adzan" className="mb-1 block text-xs text-slate-300">
                Adzan (mnt)
              </label>
              <input
                id="dur-adzan"
                type="number"
                min={1}
                max={10}
                value={config.durations.adzanMinutes}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    durations: {
                      ...prev.durations,
                      adzanMinutes: Math.max(1, Math.min(10, Number(e.target.value) || 2)),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="dur-sholat" className="mb-1 block text-xs text-slate-300">
                Sholat (mnt)
              </label>
              <input
                id="dur-sholat"
                type="number"
                min={3}
                max={30}
                value={config.durations.prayerModeMinutes}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    durations: {
                      ...prev.durations,
                      prayerModeMinutes: Math.max(3, Math.min(30, Number(e.target.value) || 10)),
                    },
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <div className="mb-2 text-xs font-medium text-slate-300">
              Countdown Iqamah per Sholat (menit)
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {IQAMAH_KEYS.map((item) => (
                <div key={item.key}>
                  <label
                    htmlFor={`iqamah-${item.key}`}
                    className="mb-1 block text-xs text-slate-400"
                  >
                    {item.label}
                  </label>
                  <input
                    id={`iqamah-${item.key}`}
                    type="number"
                    min={1}
                    max={30}
                    value={config.durations.iqamahMinutes[item.key]}
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        durations: {
                          ...prev.durations,
                          iqamahMinutes: {
                            ...prev.durations.iqamahMinutes,
                            [item.key]: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                          },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Kalender Hijriah"
          description={`Pratinjau hari ini: ${hijriPreview.formatted}`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-sm text-slate-200">Koreksi Hari (±2)</span>
            <div className="flex items-center gap-1.5">
              {[-2, -1, 0, 1, 2].map((delta) => {
                const active = config.hijri.adjustmentDays === delta;
                return (
                  <button
                    key={delta}
                    type="button"
                    onClick={() =>
                      void onUpdate((prev) => ({
                        ...prev,
                        hijri: { ...prev.hijri, adjustmentDays: delta },
                      })).then(() =>
                        onNotify(`Koreksi Hijriah: ${delta > 0 ? `+${delta}` : delta} hari.`)
                      )
                    }
                    className={`min-h-[40px] min-w-[40px] rounded-lg border text-xs font-semibold tabular-nums ${
                      active
                        ? 'border-[#F3D06B] bg-[#D4AF37] text-[#071F1A]'
                        : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                );
              })}
            </div>
          </div>
          <ToggleRow
            label="Ganti Tanggal Saat Maghrib"
            description="Mengikuti ketentuan kalender Islam dimana pergantian hari dimulai saat terbenam matahari."
            checked={config.hijri.switchAtMaghrib}
            onChange={(next) =>
              void onUpdate((prev) => ({
                ...prev,
                hijri: { ...prev.hijri, switchAtMaghrib: next },
              }))
            }
          />
        </SectionCard>

        <SectionCard
          title="Petugas Sholat Jum'at"
          description="Tampil pada panel jadwal khusus hari Jum'at dan pada slide Petugas Jum'at."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fri-khatib" className="mb-1 block text-xs text-slate-300">
                Khatib
              </label>
              <input
                id="fri-khatib"
                type="text"
                value={config.fridayOfficers.khatib}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    fridayOfficers: { ...prev.fridayOfficers, khatib: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fri-imam" className="mb-1 block text-xs text-slate-300">
                Imam
              </label>
              <input
                id="fri-imam"
                type="text"
                value={config.fridayOfficers.imam}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    fridayOfficers: { ...prev.fridayOfficers, imam: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fri-muadzin" className="mb-1 block text-xs text-slate-300">
                Muadzin
              </label>
              <input
                id="fri-muadzin"
                type="text"
                value={config.fridayOfficers.muadzin}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    fridayOfficers: { ...prev.fridayOfficers, muadzin: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fri-bilal" className="mb-1 block text-xs text-slate-300">
                Bilal
              </label>
              <input
                id="fri-bilal"
                type="text"
                value={config.fridayOfficers.bilal}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    fridayOfficers: { ...prev.fridayOfficers, bilal: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>
          <div className="mt-2">
            <ToggleRow
              label="Tampilkan Ringkas di Jadwal Hari Jum'at"
              checked={config.fridayOfficers.showOnSchedule}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  fridayOfficers: { ...prev.fridayOfficers, showOnSchedule: next },
                }))
              }
            />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
