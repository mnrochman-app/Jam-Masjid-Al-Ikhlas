import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { InfoSlide, MosqueConfig, SlideType } from '../../types/mosque';
import { compressImageFile, formatRupiah, generateId } from '../../utils/formatters';
import { ConfirmModal, SectionCard } from './AdminUiPrimitives';

interface TabSlidesProps {
  config: MosqueConfig;
  onUpdate: (updater: (prev: MosqueConfig) => MosqueConfig) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const SLIDE_TYPE_LABELS: Record<SlideType, string> = {
  poster: 'Poster / Pengumuman',
  kajian: 'Agenda Kajian',
  finance: 'Laporan Kas',
  donation: 'Infaq & QRIS',
  'friday-officers': "Petugas Jum'at",
  quote: "Al-Qur'an / Hadits",
  youtube: 'Video / Live YouTube',
};

function createEmptySlide(type: SlideType, order: number): InfoSlide {
  const id = generateId('slide');
  switch (type) {
    case 'poster':
      return {
        id,
        type,
        title: 'Pengumuman Masjid',
        subtitle: 'Tulis ringkasan informasi untuk jamaah.',
        imageUrl: '',
        caption: 'Informasi DKM',
        active: true,
        order,
      };
    case 'kajian':
      return {
        id,
        type,
        title: 'Kajian Rutin Pekanan',
        speaker: 'Nama Pemateri / Ustadz',
        scheduleLabel: 'Hari · Waktu WIB',
        location: 'Ruang Utama Masjid Al Ikhlas',
        notes: '',
        backgroundUrl: '',
        active: true,
        order,
      };
    case 'finance':
      return {
        id,
        type,
        title: 'Laporan Kas Masjid',
        periodLabel: 'Periode Pekan Ini',
        openingBalance: 0,
        income: 0,
        expense: 0,
        note: '',
        active: true,
        order,
      };
    case 'donation':
      return {
        id,
        type,
        title: 'Infaq & Shodaqoh',
        programLabel: 'Program Operasional Masjid',
        bankName: 'Bank Syariah Indonesia (BSI)',
        accountNumber: '',
        accountHolder: 'Masjid Al Ikhlas',
        nmid: '',
        qrisImageUrl: '',
        note: '',
        active: true,
        order,
      };
    case 'friday-officers':
      return {
        id,
        type,
        title: "Petugas Sholat Jum'at",
        note: 'Data nama Khatib, Imam, Muadzin, dan Bilal diatur pada tab Jadwal & Iqamah.',
        active: true,
        order,
      };
    case 'quote':
      return {
        id,
        type,
        title: 'Kutipan Ayat / Hadits',
        arabicText: '',
        translation: '',
        source: '',
        categoryLabel: 'Mutiara Hikmah',
        active: true,
        order,
      };
    case 'youtube':
      return {
        id,
        type,
        title: 'Live Streaming / Kajian YouTube',
        youtubeUrl: '',
        subtitle: 'Tempel tautan YouTube atau Live Masjidil Haram di kolom di atas.',
        mute: true,
        active: true,
        order,
      };
  }
}

export function TabSlides({ config, onUpdate, onNotify }: TabSlidesProps) {
  const [editing, setEditing] = useState<InfoSlide | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InfoSlide | null>(null);
  const [newType, setNewType] = useState<SlideType>('poster');

  const sortedSlides = [...config.slides].sort((a, b) => a.order - b.order);

  const persistSlides = async (nextSlides: InfoSlide[], msg: string) => {
    const normalized = nextSlides.map((s, idx) => ({ ...s, order: idx }));
    await onUpdate((prev) => ({ ...prev, slides: normalized }));
    onNotify(msg);
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sortedSlides.length) return;
    const copy = [...sortedSlides];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await persistSlides(copy, 'Urutan slide diperbarui.');
  };

  const handleToggleActive = async (id: string) => {
    const copy = sortedSlides.map((s) => (s.id === id ? { ...s, active: !s.active } : s));
    await persistSlides(copy, 'Status tampil slide diperbarui.');
  };

  const handleDuplicate = async (slide: InfoSlide) => {
    const clone: InfoSlide = {
      ...structuredClone(slide),
      id: generateId('slide'),
      title: `${slide.title} (Salinan)`,
      order: sortedSlides.length,
    };
    await persistSlides([...sortedSlides, clone], 'Slide berhasil diduplikasi.');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const filtered = sortedSlides.filter((s) => s.id !== deleteTarget.id);
    setDeleteTarget(null);
    await persistSlides(filtered, 'Slide dihapus.');
  };

  const handleSaveEditing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      onNotify('Judul slide wajib diisi.', 'error');
      return;
    }
    const exists = sortedSlides.some((s) => s.id === editing.id);
    const updated = exists
      ? sortedSlides.map((s) => (s.id === editing.id ? editing : s))
      : [...sortedSlides, editing];
    setEditing(null);
    await persistSlides(updated, exists ? 'Perubahan slide disimpan.' : 'Slide baru ditambahkan.');
  };

  const handleImageUpload = async (
    file: File | undefined,
    maxWidth: number,
    apply: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, maxWidth, 0.78);
      apply(compressed);
      onNotify('Gambar dikompresi & siap disimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses gambar.', 'error');
    }
  };

  const inputClass =
    'min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none';

  return (
    <div className="space-y-4">
      {/* Toolbar Tambah Slide */}
      <SectionCard
        title="Kelola Slider Informasi"
        description="Tambah, urutkan, duplikasi, atau nonaktifkan slide yang tayang di layar TV."
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="new-slide-type" className="sr-only">
            Pilih tipe slide baru
          </label>
          <select
            id="new-slide-type"
            value={newType}
            onChange={(e) => setNewType(e.target.value as SlideType)}
            className="min-h-[46px] flex-1 rounded-xl border border-white/15 bg-[#051814] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          >
            {(Object.keys(SLIDE_TYPE_LABELS) as SlideType[]).map((t) => (
              <option key={t} value={t}>
                {SLIDE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setEditing(createEmptySlide(newType, sortedSlides.length))}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Slide</span>
          </button>
        </div>

        <div className="mt-4 divide-y divide-white/8">
          {sortedSlides.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Belum ada slide informasi. Silakan tambah slide baru di atas.
            </p>
          ) : (
            sortedSlides.map((slide, idx) => (
              <div
                key={slide.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{SLIDE_TYPE_LABELS[slide.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{slide.active ? 'Aktif' : 'Nonaktif'}</span>
                    {slide.type === 'finance' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatRupiah(slide.openingBalance + slide.income - slide.expense)}
                        </span>
                      </>
                    )}
                  </div>
                  <div
                    className={`mt-0.5 truncate text-sm font-semibold ${
                      slide.active ? 'text-white' : 'text-slate-500 line-through'
                    }`}
                  >
                    {slide.title}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Geser naik ${slide.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMove(idx, 1)}
                    disabled={idx === sortedSlides.length - 1}
                    aria-label={`Geser turun ${slide.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(slide.id)}
                    aria-label={slide.active ? `Sembunyikan ${slide.title}` : `Tampilkan ${slide.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10"
                  >
                    {slide.active ? (
                      <Eye className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(structuredClone(slide))}
                    aria-label={`Edit ${slide.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-slate-200 hover:bg-white/10"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(slide)}
                    aria-label={`Duplikasi ${slide.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-slate-200 hover:bg-white/10"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(slide)}
                    aria-label={`Hapus ${slide.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </SectionCard>

      {/* Modal Form Edit / Tambah Slide */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Editor Slide Informasi"
        >
          <form
            onSubmit={(e) => void handleSaveEditing(e)}
            className="admin-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-emerald-200/15 bg-[#09211C] p-5 text-slate-100 shadow-2xl sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {SLIDE_TYPE_LABELS[editing.type]}
                </h3>
                <p className="text-xs text-slate-400">
                  Isi konten yang akan tampil pada layar TV.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[40px] rounded-lg px-3 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Judul Slide</label>
                <input
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Durasi Khusus (detik, kosongkan untuk ikuti global)
                </label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={editing.durationSeconds ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      durationSeconds: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder={`${config.display.slideDurationSeconds} (global)`}
                  className={inputClass}
                />
              </div>

              {editing.type === 'poster' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Label Atas (Opsional)
                    </label>
                    <input
                      type="text"
                      value={editing.caption ?? ''}
                      onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Subjudul / Deskripsi
                    </label>
                    <textarea
                      rows={2}
                      value={editing.subtitle}
                      onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      URL Gambar atau Upload Poster
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editing.imageUrl}
                        onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                        placeholder="https://... atau unggah gambar"
                        className={inputClass}
                      />
                      <label className="flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10">
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) =>
                            void handleImageUpload(e.target.files?.[0], 1280, (url) =>
                              setEditing({ ...editing, imageUrl: url })
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}

              {editing.type === 'kajian' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Pemateri / Ustadz
                    </label>
                    <input
                      type="text"
                      value={editing.speaker}
                      onChange={(e) => setEditing({ ...editing, speaker: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Waktu &amp; Jadwal
                    </label>
                    <input
                      type="text"
                      value={editing.scheduleLabel}
                      onChange={(e) => setEditing({ ...editing, scheduleLabel: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Lokasi
                    </label>
                    <input
                      type="text"
                      value={editing.location}
                      onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Catatan / Tema
                    </label>
                    <textarea
                      rows={2}
                      value={editing.notes ?? ''}
                      onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {editing.type === 'finance' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Periode Laporan
                    </label>
                    <input
                      type="text"
                      value={editing.periodLabel}
                      onChange={(e) => setEditing({ ...editing, periodLabel: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Saldo Awal (Rp)
                      </label>
                      <input
                        type="number"
                        value={editing.openingBalance}
                        onChange={(e) =>
                          setEditing({ ...editing, openingBalance: Number(e.target.value) || 0 })
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Pemasukan (Rp)
                      </label>
                      <input
                        type="number"
                        value={editing.income}
                        onChange={(e) =>
                          setEditing({ ...editing, income: Number(e.target.value) || 0 })
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Pengeluaran (Rp)
                      </label>
                      <input
                        type="number"
                        value={editing.expense}
                        onChange={(e) =>
                          setEditing({ ...editing, expense: Number(e.target.value) || 0 })
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-2.5 text-sm font-semibold text-[#F3D06B] tabular-nums">
                    Saldo Akhir: {formatRupiah(editing.openingBalance + editing.income - editing.expense)}
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Catatan Kaki
                    </label>
                    <input
                      type="text"
                      value={editing.note ?? ''}
                      onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              {editing.type === 'donation' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Label Program
                    </label>
                    <input
                      type="text"
                      value={editing.programLabel}
                      onChange={(e) => setEditing({ ...editing, programLabel: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Nama Bank
                    </label>
                    <input
                      type="text"
                      value={editing.bankName}
                      onChange={(e) => setEditing({ ...editing, bankName: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Nomor Rekening
                    </label>
                    <input
                      type="text"
                      value={editing.accountNumber}
                      onChange={(e) => setEditing({ ...editing, accountNumber: e.target.value })}
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Atas Nama
                    </label>
                    <input
                      type="text"
                      value={editing.accountHolder}
                      onChange={(e) => setEditing({ ...editing, accountHolder: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      NMID QRIS (Opsional)
                    </label>
                    <input
                      type="text"
                      value={editing.nmid ?? ''}
                      onChange={(e) => setEditing({ ...editing, nmid: e.target.value })}
                      placeholder="Contoh: ID1023244381308"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Gambar QRIS (URL atau Upload)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editing.qrisImageUrl ?? ''}
                        onChange={(e) => setEditing({ ...editing, qrisImageUrl: e.target.value })}
                        placeholder="Kosongkan jika belum ada"
                        className={inputClass}
                      />
                      <label className="flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10">
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>QRIS</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) =>
                            void handleImageUpload(e.target.files?.[0], 640, (url) =>
                              setEditing({ ...editing, qrisImageUrl: url })
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Catatan / Ajakan Infaq (Opsional)
                    </label>
                    <textarea
                      rows={2}
                      value={editing.note ?? ''}
                      onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {editing.type === 'friday-officers' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Catatan Tambahan
                  </label>
                  <textarea
                    rows={2}
                    value={editing.note ?? ''}
                    onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                  <p className="mt-2 text-xs text-slate-400">
                    Nama Khatib, Imam, Muadzin, dan Bilal diatur pada tab Jadwal &amp; Iqamah.
                  </p>
                </div>
              )}

              {editing.type === 'quote' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Kategori (mis. Mutiara Hadits)
                    </label>
                    <input
                      type="text"
                      value={editing.categoryLabel ?? ''}
                      onChange={(e) => setEditing({ ...editing, categoryLabel: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Teks Arab (RTL)
                    </label>
                    <textarea
                      rows={3}
                      dir="rtl"
                      value={editing.arabicText}
                      onChange={(e) => setEditing({ ...editing, arabicText: e.target.value })}
                      className="font-arabic w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-xl text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Terjemahan Indonesia
                    </label>
                    <textarea
                      rows={3}
                      value={editing.translation}
                      onChange={(e) => setEditing({ ...editing, translation: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Sumber Rujukan
                    </label>
                    <input
                      type="text"
                      value={editing.source}
                      onChange={(e) => setEditing({ ...editing, source: e.target.value })}
                      placeholder="Contoh: HR. Al-Bukhari & Muslim"
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              {editing.type === 'youtube' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      URL Video / Live YouTube atau Video ID
                    </label>
                    <input
                      type="text"
                      value={editing.youtubeUrl}
                      onChange={(e) => setEditing({ ...editing, youtubeUrl: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Keterangan (tampil bila URL kosong)
                    </label>
                    <input
                      type="text"
                      value={editing.subtitle ?? ''}
                      onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={editing.mute !== false}
                      onChange={(e) => setEditing({ ...editing, mute: e.target.checked })}
                      className="h-4 w-4 accent-[#D4AF37]"
                    />
                    <span>Bisukan suara otomatis (disarankan untuk autoplay TV)</span>
                  </label>
                </>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[46px] rounded-xl border border-white/15 px-4 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[46px] rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453]"
              >
                Simpan Slide
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Slide?"
        message={`Slide "${deleteTarget?.title ?? ''}" akan dihapus dari daftar tayang TV.`}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </div>
  );
}
