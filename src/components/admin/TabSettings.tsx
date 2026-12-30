import { useState } from 'react';
import {
  Cloud,
  Download,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { THEME_LIST } from '../../data/themes';
import { DEFAULT_DISPLAY_ID, FIREBASE_PROJECT_ID } from '../../services/firebaseClient';
import type {
  MosqueConfig,
  SyncProvider,
  SyncStatus,
  TVLayoutId,
} from '../../types/mosque';
import { mergeWithDefaultConfig } from '../../utils/configMerge';
import {
  compressImageFile,
  downloadJsonFile,
  formatTimeAgoId,
  generateId,
} from '../../utils/formatters';
import { ConfirmModal, SectionCard, ToggleRow } from './AdminUiPrimitives';

interface TabSettingsProps {
  config: MosqueConfig;
  syncStatus: SyncStatus;
  onUpdate: (updater: (prev: MosqueConfig) => MosqueConfig) => Promise<void>;
  onReplace: (next: MosqueConfig) => Promise<void>;
  onPullNow: () => Promise<MosqueConfig | null>;
  onPushNow: () => Promise<{ ok: boolean; warning?: string; errorMessage?: string }>;
  onResetAll: () => Promise<MosqueConfig>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function TabSettings({
  config,
  syncStatus,
  onUpdate,
  onReplace,
  onPullNow,
  onPushNow,
  onResetAll,
  onNotify,
}: TabSettingsProps) {
  const { user, isAuthorizedAdmin, checkingRole, signingIn, authError, signInWithGoogle, signOut } =
    useFirebaseAuth();
  const [newPin, setNewPin] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const inputClass =
    'min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none';

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 320, 0.85);
      await onUpdate((prev) => ({
        ...prev,
        identity: { ...prev.identity, logoUrl: dataUrl },
      }));
      onNotify('Logo masjid berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat logo.', 'error');
    }
  };

  const handlePinSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newPin)) {
      onNotify('PIN harus terdiri dari 4–6 angka.', 'error');
      return;
    }
    await onUpdate((prev) => ({ ...prev, adminPin: newPin }));
    setNewPin('');
    onNotify('PIN admin berhasil diperbarui.');
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const merged = mergeWithDefaultConfig(parsed);
      await onReplace(merged);
      onNotify('Backup JSON berhasil diimpor & diterapkan.');
    } catch {
      onNotify('File JSON tidak valid atau rusak.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <SectionCard title="Identitas & Logo Masjid">
          <div className="space-y-3">
            <div>
              <label htmlFor="id-name" className="mb-1 block text-xs text-slate-300">
                Nama Masjid
              </label>
              <input
                id="id-name"
                type="text"
                value={config.identity.name}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    identity: { ...prev.identity, name: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="id-subtitle" className="mb-1 block text-xs text-slate-300">
                Alamat / Subjudul
              </label>
              <input
                id="id-subtitle"
                type="text"
                value={config.identity.subtitle}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    identity: { ...prev.identity, subtitle: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="id-city" className="mb-1 block text-xs text-slate-300">
                Label Kota / Zona Waktu
              </label>
              <input
                id="id-city"
                type="text"
                value={config.identity.cityLabel}
                onChange={(e) =>
                  void onUpdate((prev) => ({
                    ...prev,
                    identity: { ...prev.identity, cityLabel: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="id-logo" className="mb-1 block text-xs text-slate-300">
                Logo Masjid (URL atau Upload; kosong = SVG kubah)
              </label>
              <div className="flex items-center gap-2">
                {config.identity.logoUrl.trim() && (
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-emerald-200/20 bg-[#144935]">
                    <img
                      src={config.identity.logoUrl}
                      alt="Preview Logo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <input
                  id="id-logo"
                  type="text"
                  value={config.identity.logoUrl}
                  onChange={(e) =>
                    void onUpdate((prev) => ({
                      ...prev,
                      identity: { ...prev.identity, logoUrl: e.target.value },
                    }))
                  }
                  placeholder="https://... atau unggah"
                  className={inputClass}
                />
                <label className="flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => void handleLogoUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Kontak Person DKM"
          description="Ditampilkan pada slide Infaq & QRIS agar jamaah mudah menghubungi pengurus."
          action={
            <button
              type="button"
              onClick={() => {
                void onUpdate((prev) => ({
                  ...prev,
                  identity: {
                    ...prev.identity,
                    contacts: [
                      ...prev.identity.contacts,
                      { id: generateId('cp'), name: '', phone: '' },
                    ],
                  },
                }));
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#D4AF37] px-3 text-xs font-semibold text-[#071F1A] hover:bg-[#E5C453] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          }
        >
          {config.identity.contacts.length === 0 ? (
            <p className="text-xs text-slate-400">
              Belum ada kontak person. Klik &quot;Tambah&quot; untuk memasukkan nomor pengurus DKM.
            </p>
          ) : (
            <div className="space-y-2.5">
              {config.identity.contacts.map((contact, idx) => (
                <div
                  key={contact.id}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-2.5 sm:grid-cols-[1fr_1fr_auto] sm:items-center"
                >
                  <input
                    type="text"
                    aria-label={`Nama kontak ${idx + 1}`}
                    value={contact.name}
                    placeholder="Nama (mis. Ustd. Arif)"
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        identity: {
                          ...prev.identity,
                          contacts: prev.identity.contacts.map((c) =>
                            c.id === contact.id ? { ...c, name: e.target.value } : c
                          ),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="tel"
                    aria-label={`Nomor telepon kontak ${idx + 1}`}
                    value={contact.phone}
                    placeholder="08xx xxxx xxxx"
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        identity: {
                          ...prev.identity,
                          contacts: prev.identity.contacts.map((c) =>
                            c.id === contact.id ? { ...c, phone: e.target.value } : c
                          ),
                        },
                      }))
                    }
                    className={`${inputClass} tabular-nums`}
                  />
                  <button
                    type="button"
                    aria-label={`Hapus kontak ${contact.name || idx + 1}`}
                    onClick={() =>
                      void onUpdate((prev) => ({
                        ...prev,
                        identity: {
                          ...prev.identity,
                          contacts: prev.identity.contacts.filter((c) => c.id !== contact.id),
                        },
                      })).then(() => onNotify('Kontak person dihapus.', 'info'))
                    }
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-500/30 text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Tema & Tata Letak Layar TV">
          <div className="space-y-2.5">
            {THEME_LIST.map((t) => {
              const active = config.display.themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    void onUpdate((prev) => ({
                      ...prev,
                      display: { ...prev.display, themeId: t.id },
                    })).then(() => onNotify(`Tema TV diubah ke ${t.name}.`))
                  }
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">{t.name}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{t.description}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                    {t.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <span className="mb-2 block text-xs font-medium text-slate-300">
              Tata Letak Jadwal Sholat
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { id: 'syiarhub-split', label: 'Split Showcase' },
                  { id: 'side-panel', label: 'Panel Sisi Kiri' },
                  { id: 'bottom-bar', label: 'Bar Horizontal' },
                ] as Array<{ id: TVLayoutId; label: string }>
              ).map((opt) => {
                const active = config.display.layoutId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      void onUpdate((prev) => ({
                        ...prev,
                        display: { ...prev.display, layoutId: opt.id },
                      })).then(() => onNotify(`Tata letak TV: ${opt.label}.`))
                    }
                    className={`min-h-[46px] whitespace-nowrap rounded-xl border px-3 text-sm font-medium ${
                      active
                        ? 'border-[#F3D06B] bg-[#D4AF37] text-[#071F1A]'
                        : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <label htmlFor="slide-duration" className="mb-1 block text-xs text-slate-300">
              Durasi Default per Slide (5–30 detik)
            </label>
            <input
              id="slide-duration"
              type="number"
              min={5}
              max={30}
              value={config.display.slideDurationSeconds}
              onChange={(e) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: {
                    ...prev.display,
                    slideDurationSeconds: Math.max(5, Math.min(30, Number(e.target.value) || 10)),
                  },
                }))
              }
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </SectionCard>

        <SectionCard title="Proteksi Layar TV 24/7">
          <div className="divide-y divide-white/8">
            <ToggleRow
              label="Anti Burn-In (Micro Pixel Shift)"
              description="Menggeser kanvas 1–2px secara berkala untuk menjaga panel LED/OLED TV."
              checked={config.display.antiBurnIn}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: { ...prev.display, antiBurnIn: next },
                }))
              }
            />
            <ToggleRow
              label="Screen Wake Lock API"
              description="Mencegah layar Android TV/tablet mati otomatis."
              checked={config.display.wakeLockEnabled}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: { ...prev.display, wakeLockEnabled: next },
                }))
              }
            />
            <ToggleRow
              label="Jadwal Layar Redup Malam Otomatis"
              description="Aktif sesuai jam mulai & selesai di bawah."
              checked={config.display.autoDimNight}
              onChange={(next) =>
                void onUpdate((prev) => ({
                  ...prev,
                  display: { ...prev.display, autoDimNight: next },
                }))
              }
            />
          </div>
          {config.display.autoDimNight && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dim-start" className="mb-1 block text-xs text-slate-400">
                  Mulai Redup
                </label>
                <input
                  id="dim-start"
                  type="time"
                  value={config.display.dimStartTime}
                  onChange={(e) =>
                    void onUpdate((prev) => ({
                      ...prev,
                      display: { ...prev.display, dimStartTime: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="dim-end" className="mb-1 block text-xs text-slate-400">
                  Selesai Redup
                </label>
                <input
                  id="dim-end"
                  type="time"
                  value={config.display.dimEndTime}
                  onChange={(e) =>
                    void onUpdate((prev) => ({
                      ...prev,
                      display: { ...prev.display, dimEndTime: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* Sync Adapter, PIN Keamanan, dan Backup JSON */}
      <div className="space-y-4">
        <SectionCard
          title="Sync Adapter Lintas Perangkat"
          description="Terhubung otomatis ke Firebase Firestore agar HP Pengurus & TV Android sinkron seketika."
          action={
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{syncStatus.connected ? 'Siap' : 'Gagal'}</span>
            </span>
          }
        >
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                { id: 'firestore', label: 'Cloud Otomatis' },
                { id: 'local', label: 'Lokal' },
                { id: 'firebase-rtdb', label: 'RTDB' },
                { id: 'rest-api', label: 'REST API' },
              ] as Array<{ id: SyncProvider; label: string }>
            ).map((p) => {
              const active = config.sync.provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    void onUpdate((prev) => ({
                      ...prev,
                      sync: { ...prev.sync, provider: p.id },
                    })).then(() => onNotify(`Mode sinkronisasi: ${p.label}.`))
                  }
                  className={`min-h-[44px] whitespace-nowrap rounded-xl border px-2 text-xs font-semibold sm:text-[13px] ${
                    active
                      ? 'border-[#F3D06B] bg-[#D4AF37] text-[#071F1A]'
                      : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {config.sync.provider === 'firestore' && (
            <div className="space-y-3 rounded-xl border border-emerald-200/15 bg-[#051814] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-medium text-emerald-300">
                  Firebase Firestore Aktif Otomatis
                </span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  {FIREBASE_PROJECT_ID} · displays/{DEFAULT_DISPLAY_ID}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                <strong className="text-white">TV Android</strong> cukup membuka halaman{' '}
                <strong className="text-white">#/tv</strong> tanpa login. Untuk menyimpan perubahan
                dari <strong className="text-white">HP Pengurus</strong> ke semua layar TV secara
                real-time, masuk menggunakan akun Google Admin DKM di bawah ini.
              </p>

              {!user ? (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signInWithGoogle()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453] disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>{signingIn ? 'Membuka Google...' : 'Masuk dengan Google (Admin DKM)'}</span>
                </button>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">
                        {user.displayName || user.email}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">{user.email}</div>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        checkingRole
                          ? 'text-slate-400'
                          : isAuthorizedAdmin
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {checkingRole
                        ? 'Memeriksa...'
                        : isAuthorizedAdmin
                          ? 'Admin DKM'
                          : 'Belum Terdaftar'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={publishing || !isAuthorizedAdmin}
                      onClick={() => {
                        setPublishing(true);
                        void onPushNow()
                          .then((res) => {
                            if (res.ok) {
                              onNotify(
                                res.warning === 'oversized-image'
                                  ? 'Terkirim! Gambar base64 besar dilewati — gunakan URL gambar.'
                                  : 'Berhasil diterbitkan ke semua TV Android!'
                              );
                            } else {
                              onNotify(
                                res.errorMessage ||
                                  (res.warning === 'unauthorized'
                                    ? 'Akun ini belum memiliki izin tulis Admin DKM.'
                                    : 'Masuk akun Google Admin terlebih dahulu.'),
                                'error'
                              );
                            }
                          })
                          .catch((err) => {
                            onNotify(
                              err instanceof Error ? err.message : 'Gagal menerbitkan ke Firestore.',
                              'error'
                            );
                          })
                          .finally(() => setPublishing(false));
                      }}
                      className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{publishing ? 'Mengirim...' : 'Terbitkan ke Semua TV'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 px-3 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}

              {authError && <p className="text-xs text-rose-300">{authError}</p>}
            </div>
          )}

          {config.sync.provider === 'local' && (
            <p className="rounded-xl border border-white/10 bg-[#051814] p-3 text-xs leading-relaxed text-slate-300">
              Mode Lokal menyimpan data di browser dan langsung menyinkronkan tab{' '}
              <strong className="text-white">#/admin</strong> dan{' '}
              <strong className="text-white">#/tv</strong> secara real-time. Untuk
              penggunaan live lintas HP pengurus dan TV Android, pilih tab{' '}
              <strong className="text-white">Cloud Otomatis</strong>.
            </p>
          )}

          {config.sync.provider === 'firebase-rtdb' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="fb-url" className="mb-1 block text-xs text-slate-300">
                  Firebase Realtime Database URL
                </label>
                <input
                  id="fb-url"
                  type="url"
                  value={config.sync.firebase.databaseURL}
                  onChange={(e) =>
                    void onUpdate((prev) => ({
                      ...prev,
                      sync: {
                        ...prev.sync,
                        firebase: { ...prev.sync.firebase, databaseURL: e.target.value },
                      },
                    }))
                  }
                  placeholder="https://proyek-anda-default-rtdb.asia-southeast1.firebasedatabase.app"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="fb-path" className="mb-1 block text-xs text-slate-300">
                    Node Path
                  </label>
                  <input
                    id="fb-path"
                    type="text"
                    value={config.sync.firebase.nodePath}
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        sync: {
                          ...prev.sync,
                          firebase: { ...prev.sync.firebase, nodePath: e.target.value },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="fb-token" className="mb-1 block text-xs text-slate-300">
                    Auth Token (Opsional)
                  </label>
                  <input
                    id="fb-token"
                    type="password"
                    value={config.sync.firebase.authToken ?? ''}
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        sync: {
                          ...prev.sync,
                          firebase: { ...prev.sync.firebase, authToken: e.target.value },
                        },
                      }))
                    }
                    placeholder="Kosongkan jika publik"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {config.sync.provider === 'rest-api' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="rest-url" className="mb-1 block text-xs text-slate-300">
                  Endpoint URL (GET / PUT JSON)
                </label>
                <input
                  id="rest-url"
                  type="url"
                  value={config.sync.restApi.endpointUrl}
                  onChange={(e) =>
                    void onUpdate((prev) => ({
                      ...prev,
                      sync: {
                        ...prev.sync,
                        restApi: { ...prev.sync.restApi, endpointUrl: e.target.value },
                      },
                    }))
                  }
                  placeholder="https://domain-masjid.id/api/display-config.php"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rest-key" className="mb-1 block text-xs text-slate-300">
                    Bearer API Key (Opsional)
                  </label>
                  <input
                    id="rest-key"
                    type="password"
                    value={config.sync.restApi.apiKey ?? ''}
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        sync: {
                          ...prev.sync,
                          restApi: { ...prev.sync.restApi, apiKey: e.target.value },
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="rest-poll" className="mb-1 block text-xs text-slate-300">
                    Polling (detik)
                  </label>
                  <input
                    id="rest-poll"
                    type="number"
                    min={5}
                    max={300}
                    value={config.sync.restApi.pollIntervalSeconds}
                    onChange={(e) =>
                      void onUpdate((prev) => ({
                        ...prev,
                        sync: {
                          ...prev.sync,
                          restApi: {
                            ...prev.sync.restApi,
                            pollIntervalSeconds: Math.max(5, Number(e.target.value) || 15),
                          },
                        },
                      }))
                    }
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Sinkron terakhir: {formatTimeAgoId(syncStatus.lastSyncedAt)}</span>
            {config.sync.provider !== 'local' && (
              <button
                type="button"
                onClick={() =>
                  void onPullNow().then((res) =>
                    onNotify(
                      res ? 'Data terbaru berhasil ditarik.' : 'Tidak ada pembaruan atau koneksi gagal.',
                      res ? 'success' : 'error'
                    )
                  )
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-white hover:bg-white/10"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tarik Sekarang</span>
              </button>
            )}
          </div>
          {syncStatus.errorMessage && (
            <p className="mt-2 text-xs text-rose-300">{syncStatus.errorMessage}</p>
          )}
        </SectionCard>

        <SectionCard title="Keamanan PIN Admin">
          <form onSubmit={(e) => void handlePinSave(e)} className="flex gap-2.5">
            <label htmlFor="new-pin-input" className="sr-only">
              PIN Admin Baru
            </label>
            <input
              id="new-pin-input"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="PIN baru (4–6 angka)"
              className={`${inputClass} tracking-widest`}
            />
            <button
              type="submit"
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453] whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Simpan</span>
            </button>
          </form>
        </SectionCard>

        <SectionCard
          title="Backup & Pemulihan JSON"
          description="Ekspor seluruh jadwal, slide, running text, dan pengaturan ke satu file JSON."
        >
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                downloadJsonFile('backup-masjid-al-ikhlas.json', config);
                onNotify('File backup JSON berhasil diunduh.');
              }}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-white hover:bg-white/10"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Ekspor JSON</span>
            </button>

            <label className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-white hover:bg-white/10">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Impor JSON</span>
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void handleImportJson(e.target.files?.[0])}
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 text-sm font-medium text-rose-200 hover:bg-rose-950/60"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset ke Data Bawaan Masjid Al Ikhlas</span>
          </button>
        </SectionCard>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Reset Seluruh Pengaturan?"
        message="Semua perubahan slide, ticker, offset jadwal, dan pengaturan akan dikembalikan ke data awal Masjid Al Ikhlas."
        confirmLabel="Ya, Reset"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          void onResetAll().then(() =>
            onNotify('Aplikasi dikembalikan ke pengaturan awal.', 'info')
          );
        }}
      />
    </div>
  );
}
