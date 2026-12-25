import { useCallback, useState } from 'react';
import {
  CalendarClock,
  Images,
  MessageSquareText,
  MonitorPlay,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import type { AdminTabId, MosqueConfig, SyncStatus } from '../../types/mosque';
import { AdminPinGate } from './AdminPinGate';
import { ToastBanner, type ToastMessage } from './AdminUiPrimitives';
import { TabQuickControl } from './TabQuickControl';
import { TabSchedule } from './TabSchedule';
import { TabSettings } from './TabSettings';
import { TabSlides } from './TabSlides';
import { TabTicker } from './TabTicker';

interface AdminRemoteViewProps {
  config: MosqueConfig;
  syncStatus: SyncStatus;
  onUpdate: (updater: (prev: MosqueConfig) => MosqueConfig) => Promise<void>;
  onReplace: (next: MosqueConfig) => Promise<void>;
  onPullNow: () => Promise<MosqueConfig | null>;
  onPushNow: () => Promise<{ ok: boolean; warning?: string }>;
  onResetAll: () => Promise<MosqueConfig>;
  onOpenTv: () => void;
}

const ADMIN_TABS: Array<{
  id: AdminTabId;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: 'control', label: 'Kontrol', icon: SlidersHorizontal },
  { id: 'slides', label: 'Slider', icon: Images },
  { id: 'ticker', label: 'Ticker', icon: MessageSquareText },
  { id: 'schedule', label: 'Jadwal', icon: CalendarClock },
  { id: 'settings', label: 'Sistem', icon: Settings },
];

export function AdminRemoteView({
  config,
  syncStatus,
  onUpdate,
  onReplace,
  onPullNow,
  onPushNow,
  onResetAll,
  onOpenTv,
}: AdminRemoteViewProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('control');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random()}`;
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    []
  );

  if (!unlocked) {
    return (
      <AdminPinGate
        expectedPin={config.adminPin}
        mosqueName={config.identity.name}
        logoUrl={config.identity.logoUrl}
        onSuccess={() => setUnlocked(true)}
        onBackToTv={onOpenTv}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#041613] pb-20 text-slate-100 lg:pb-10">
      {/* Header Sticky Ringkas */}
      <header className="sticky top-0 z-30 border-b border-emerald-200/12 bg-[#061D19]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 lg:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-white">
              {config.identity.name}
            </h1>
            <p className="truncate text-[11px] text-slate-400">
              Remote Control Admin
            </p>
          </div>

          {/* Navigasi tab horizontal di desktop */}
          <nav
            aria-label="Navigasi Admin Desktop"
            className="hidden items-center gap-1 lg:flex"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#D4AF37] text-[#071F1A]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenTv}
            className="flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3.5 text-xs font-semibold text-[#F3D06B] hover:bg-[#D4AF37]/25 whitespace-nowrap"
          >
            <MonitorPlay className="h-4 w-4" aria-hidden="true" />
            <span>Layar TV</span>
          </button>
        </div>
      </header>

      {/* Konten Tab Aktif */}
      <main className="mx-auto max-w-6xl px-4 py-5 lg:px-6 lg:py-6">
        {activeTab === 'control' && (
          <TabQuickControl config={config} onUpdate={onUpdate} onNotify={notify} />
        )}
        {activeTab === 'slides' && (
          <TabSlides config={config} onUpdate={onUpdate} onNotify={notify} />
        )}
        {activeTab === 'ticker' && (
          <TabTicker config={config} onUpdate={onUpdate} onNotify={notify} />
        )}
        {activeTab === 'schedule' && (
          <TabSchedule config={config} onUpdate={onUpdate} onNotify={notify} />
        )}
        {activeTab === 'settings' && (
          <TabSettings
            config={config}
            syncStatus={syncStatus}
            onUpdate={onUpdate}
            onReplace={onReplace}
            onPullNow={onPullNow}
            onPushNow={onPushNow}
            onResetAll={onResetAll}
            onNotify={notify}
          />
        )}
      </main>

      {/* Bottom Navigation Bar untuk HP (mobile-first Android style) */}
      <nav
        aria-label="Navigasi Bawah Admin"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 items-center border-t border-emerald-200/12 bg-[#061D19]/95 backdrop-blur-md lg:hidden"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#F3D06B]' : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
