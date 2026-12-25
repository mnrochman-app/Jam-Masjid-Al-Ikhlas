import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminRemoteView } from './components/admin/AdminRemoteView';
import { TVDisplayView } from './components/tv/TVDisplayView';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';
import { useMosqueConfig } from './hooks/useMosqueConfig';

type RouteMode = 'tv' | 'admin';

function resolveRouteFromHash(hash: string): RouteMode {
  const normalized = hash.replace(/^#\/?/, '').toLowerCase().trim();
  if (normalized === 'admin' || normalized.startsWith('admin/')) {
    return 'admin';
  }
  return 'tv';
}

function MosqueAppShell() {
  const [route, setRoute] = useState<RouteMode>(() =>
    typeof window !== 'undefined' ? resolveRouteFromHash(window.location.hash) : 'tv'
  );
  const { config, syncStatus, updateConfig, replaceConfig, pullNow, pushNow, resetAll } =
    useMosqueConfig();

  useEffect(() => {
    const onHashChange = () => {
      setRoute(resolveRouteFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((target: RouteMode) => {
    window.location.hash = target === 'admin' ? '#/admin' : '#/tv';
    setRoute(target);
  }, []);

  if (route === 'admin') {
    return (
      <AdminRemoteView
        config={config}
        syncStatus={syncStatus}
        onUpdate={updateConfig}
        onReplace={replaceConfig}
        onPullNow={pullNow}
        onPushNow={pushNow}
        onResetAll={resetAll}
        onOpenTv={() => navigate('tv')}
      />
    );
  }

  return (
    <TVDisplayView
      config={config}
      syncStatus={syncStatus}
      onOpenAdmin={() => navigate('admin')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseAuthProvider>
        <MosqueAppShell />
      </FirebaseAuthProvider>
    </ErrorBoundary>
  );
}

/**
 * ============================================================================
 * PANDUAN SINGKAT PENGUJIAN & INTEGRASI LIVE
 * ============================================================================
 *
 * 1. Uji Mode Dual-Tab (Tanpa Backend / Local Demo):
 *    - Tab 1: Buka URL aplikasi dengan hash `#/tv` (atau root `#/`).
 *    - Tab 2: Buka URL yang sama dengan hash `#/admin` (atau tekan tombol `A` di layar TV).
 *    - Masukkan PIN admin bawaan: `1234` (ubah kapan saja di tab Sistem).
 *    - Coba tekan tombol "Uji Adzan", "Uji Iqamah", ubah tema/layout, atau tambah
 *      pesan running text; tab `#/tv` langsung berubah real-time via BroadcastChannel API.
 *
 * 2. Integrasi Sinkronisasi Cloud (HP Pengurus <-> Android TV):
 *    - Firebase Realtime Database:
 *      a) Buat proyek Firebase & aktifkan Realtime Database (region asia-southeast1).
 *      b) Di panel `#/admin` -> tab Sistem -> Sync Adapter -> pilih "Firebase".
 *      c) Isi Database URL (mis. https://proyek-anda-default-rtdb.asia-southeast1.firebasedatabase.app),
 *         Node Path (`masjid_al_ikhlas/config`), dan Auth Token jika rules diproteksi.
 *    - REST API Eksternal (PHP/MySQL, Node.js, Cloudflare Worker):
 *      a) Sediakan endpoint yang melayani `GET` (kembalikan JSON config) dan `PUT` (simpan JSON config).
 *      b) Pilih "REST API" pada Sync Adapter, masukkan URL endpoint & interval polling.
 *
 * 3. Menjalankan di Android TV / Smart TV 24/7:
 *    - Build statis dengan `npm run build` lalu deploy folder `dist/` ke hosting statis
 *      atau server lokal di jaringan masjid.
 *    - Buka URL `#/tv` menggunakan aplikasi Kiosk Browser (mis. Fully Kiosk Browser / TV Bro)
 *      dengan mode layar penuh & auto-start on boot. Perhitungan waktu sholat dan Hijriah
 *      tetap berjalan 100% offline meski koneksi internet sempat terputus.
 */
