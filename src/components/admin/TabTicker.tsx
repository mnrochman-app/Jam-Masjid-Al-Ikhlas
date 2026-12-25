import { useState } from 'react';
import { AlertTriangle, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type { MosqueConfig, TickerItem, TickerSpeed } from '../../types/mosque';
import { generateId } from '../../utils/formatters';
import { ConfirmModal, SectionCard } from './AdminUiPrimitives';

interface TabTickerProps {
  config: MosqueConfig;
  onUpdate: (updater: (prev: MosqueConfig) => MosqueConfig) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const SPEED_OPTIONS: Array<{ id: TickerSpeed; label: string }> = [
  { id: 'slow', label: 'Lambat' },
  { id: 'medium', label: 'Sedang' },
  { id: 'fast', label: 'Cepat' },
];

export function TabTicker({ config, onUpdate, onNotify }: TabTickerProps) {
  const [newText, setNewText] = useState('');
  const [newPriority, setNewPriority] = useState<'normal' | 'urgent'>('normal');
  const [deleteTarget, setDeleteTarget] = useState<TickerItem | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) {
      onNotify('Teks berjalan tidak boleh kosong.', 'error');
      return;
    }
    const item: TickerItem = {
      id: generateId('tick'),
      text: newText.trim(),
      active: true,
      priority: newPriority,
    };
    await onUpdate((prev) => ({
      ...prev,
      ticker: [item, ...prev.ticker],
    }));
    setNewText('');
    setNewPriority('normal');
    onNotify('Pesan running text ditambahkan.');
  };

  const handleToggle = async (id: string) => {
    await onUpdate((prev) => ({
      ...prev,
      ticker: prev.ticker.map((t) => (t.id === id ? { ...t, active: !t.active } : t)),
    }));
    onNotify('Status pesan ticker diperbarui.');
  };

  const handleTogglePriority = async (id: string) => {
    await onUpdate((prev) => ({
      ...prev,
      ticker: prev.ticker.map((t) =>
        t.id === id ? { ...t, priority: t.priority === 'urgent' ? 'normal' : 'urgent' } : t
      ),
    }));
    onNotify('Prioritas pesan ticker diperbarui.', 'info');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await onUpdate((prev) => ({
      ...prev,
      ticker: prev.ticker.filter((t) => t.id !== deleteTarget.id),
    }));
    setDeleteTarget(null);
    onNotify('Pesan running text dihapus.');
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Kecepatan & Pesan Baru"
        description="Pesan berprioritas Darurat otomatis menimpa ticker normal dengan latar amber di layar TV."
      >
        <div className="mb-4">
          <span className="mb-2 block text-xs font-medium text-slate-300">
            Kecepatan Teks Berjalan
          </span>
          <div className="grid grid-cols-3 gap-2">
            {SPEED_OPTIONS.map((opt) => {
              const active = config.display.tickerSpeed === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    void onUpdate((prev) => ({
                      ...prev,
                      display: { ...prev.display, tickerSpeed: opt.id },
                    })).then(() => onNotify(`Kecepatan ticker: ${opt.label}.`))
                  }
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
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

        <form onSubmit={(e) => void handleAdd(e)} className="space-y-3 border-t border-white/10 pt-4">
          <label htmlFor="new-ticker-text" className="block text-xs font-medium text-slate-300">
            Tambah Pesan Running Text
          </label>
          <textarea
            id="new-ticker-text"
            rows={2}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Tulis imbauan atau pengumuman singkat..."
            className="w-full rounded-xl border border-white/15 bg-[#051814] px-3.5 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Prioritas pesan"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as 'normal' | 'urgent')}
              className="min-h-[46px] rounded-xl border border-white/15 bg-[#051814] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="normal">Normal</option>
              <option value="urgent">Prioritas / Darurat</option>
            </select>
            <button
              type="submit"
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambahkan Pesan</span>
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={`Daftar Pesan (${config.ticker.length})`}>
        <div className="divide-y divide-white/8">
          {config.ticker.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Belum ada pesan running text.
            </p>
          ) : (
            config.ticker.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={
                        item.priority === 'urgent'
                          ? 'font-semibold text-amber-300'
                          : 'text-slate-400'
                      }
                    >
                      {item.priority === 'urgent' ? 'Prioritas Darurat' : 'Normal'}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-400">
                      {item.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-sm leading-relaxed ${
                      item.active ? 'text-slate-100' : 'text-slate-500 line-through'
                    }`}
                  >
                    {item.text}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleTogglePriority(item.id)}
                    aria-label="Ubah prioritas pesan"
                    title="Tandai sebagai prioritas/darurat"
                    className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border transition-colors ${
                      item.priority === 'urgent'
                        ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                        : 'border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggle(item.id)}
                    aria-label={item.active ? 'Nonaktifkan pesan' : 'Aktifkan pesan'}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10"
                  >
                    {item.active ? (
                      <Eye className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Hapus pesan"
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Pesan Ticker?"
        message="Pesan ini akan dihapus dari teks berjalan di layar TV."
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
