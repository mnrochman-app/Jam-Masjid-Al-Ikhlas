import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_MOSQUE_CONFIG } from '../data/defaultConfig';
import type { MosqueConfig, SyncConfig, SyncStatus } from '../types/mosque';
import { mergeWithDefaultConfig } from '../utils/configMerge';
import { buildFirestoreDisplayPayload, findDisplayRuleViolation } from '../utils/firestoreSanitize';
import { safeClone } from '../utils/formatters';
import {
  DEFAULT_DISPLAY_ID,
  OperationType,
  SUPER_ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
} from './firebaseClient';

/**
 * Modular Sync Adapter untuk Display Masjid Al Ikhlas.
 *
 * Arsitektur:
 * 1. `firestore` (default aktif — Cloud Real-Time Otomatis):
 *    Menghubungkan TV Android & HP Pengurus secara instan via Firebase Firestore
 *    `onSnapshot` pada dokumen publik `displays/masjid-al-ikhlas`.
 *    Tulis hanya diizinkan bagi admin terverifikasi (Google Sign-In).
 * 2. `local`: Offline-first LocalStorage + BroadcastChannel lintas tab.
 * 3. `firebase-rtdb`: Adapter REST opsional untuk Firebase Realtime Database eksternal.
 * 4. `rest-api`: Adapter generik untuk backend PHP/MySQL atau Node.js eksternal.
 */

export const STORAGE_KEY = 'masjid_al_ikhlas_config_v5';
const CHANNEL_NAME = 'masjid_al_ikhlas_sync_channel';

type ConfigListener = (config: MosqueConfig) => void;
type StatusListener = (status: SyncStatus) => void;

function buildFirebaseRtdbUrl(sync: SyncConfig): string | null {
  const base = sync.firebase.databaseURL.trim().replace(/\/+$/, '');
  if (!base || !/^https?:\/\//i.test(base)) return null;
  const path = sync.firebase.nodePath.trim().replace(/^\/+|\/+$/g, '') || 'masjid_al_ikhlas/config';
  const authToken = sync.firebase.authToken?.trim();
  return authToken
    ? `${base}/${path}.json?auth=${encodeURIComponent(authToken)}`
    : `${base}/${path}.json`;
}

function normalizeRemoteFirestoreDoc(
  remoteData: Record<string, unknown>,
  localConfig: MosqueConfig
): MosqueConfig {
  const ts = remoteData.updatedAt;
  const updatedAtMs =
    ts instanceof Timestamp
      ? ts.toMillis()
      : typeof ts === 'number'
        ? ts
        : Date.now();

  // Pertahankan adminPin & sync setting lokal perangkat (tidak disimpan di dokumen publik)
  const merged = mergeWithDefaultConfig({
    ...remoteData,
    updatedAt: updatedAtMs,
    adminPin: localConfig.adminPin,
    sync: localConfig.sync,
  });

  return merged;
}

class SyncService {
  private channel: BroadcastChannel | null = null;
  private configListeners = new Set<ConfigListener>();
  private statusListeners = new Set<StatusListener>();
  private pollTimer: number | null = null;
  private firestoreUnsub: Unsubscribe | null = null;
  private status: SyncStatus = {
    provider: 'firestore',
    connected: true,
    lastSyncedAt: null,
    errorMessage: null,
  };

  constructor() {
    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event: MessageEvent<unknown>) => {
          const payload = event.data as { type?: string; config?: unknown } | null;
          if (payload?.type === 'CONFIG_UPDATED' && payload.config) {
            const merged = mergeWithDefaultConfig(payload.config);
            this.updateStatus({
              provider: merged.sync.provider,
              connected: true,
              lastSyncedAt: Date.now(),
              errorMessage: null,
            });
            this.emitConfig(merged);
          }
        };
      }

      window.addEventListener('storage', this.handleStorageEvent);
    }
  }

  private handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as unknown;
      const merged = mergeWithDefaultConfig(parsed);
      this.updateStatus({
        provider: merged.sync.provider,
        connected: true,
        lastSyncedAt: Date.now(),
        errorMessage: null,
      });
      this.emitConfig(merged);
    } catch {
      // Abaikan payload rusak
    }
  };

  private emitConfig(config: MosqueConfig) {
    this.configListeners.forEach((cb) => cb(config));
  }

  private updateStatus(next: SyncStatus) {
    this.status = next;
    this.statusListeners.forEach((cb) => cb(next));
  }

  public getStatus(): SyncStatus {
    return this.status;
  }

  public subscribeConfig(cb: ConfigListener): () => void {
    this.configListeners.add(cb);
    return () => {
      this.configListeners.delete(cb);
    };
  }

  public subscribeStatus(cb: StatusListener): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  public loadLocal(): MosqueConfig {
    if (typeof window === 'undefined') return safeClone(DEFAULT_MOSQUE_CONFIG);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = { ...safeClone(DEFAULT_MOSQUE_CONFIG), updatedAt: Date.now() };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        this.updateStatus({
          provider: seed.sync.provider,
          connected: true,
          lastSyncedAt: Date.now(),
          errorMessage: null,
        });
        return seed;
      }
      const merged = mergeWithDefaultConfig(JSON.parse(raw));
      this.updateStatus({
        provider: merged.sync.provider,
        connected: true,
        lastSyncedAt: merged.updatedAt || Date.now(),
        errorMessage: null,
      });
      return merged;
    } catch {
      return safeClone(DEFAULT_MOSQUE_CONFIG);
    }
  }

  public async save(nextConfig: MosqueConfig): Promise<MosqueConfig> {
    const stamped: MosqueConfig = {
      ...nextConfig,
      updatedAt: Date.now(),
    };

    // Selalu simpan ke LocalStorage agar offline-first tetap terjamin di Android TV
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
      this.channel?.postMessage({ type: 'CONFIG_UPDATED', config: stamped });
    }

    this.emitConfig(stamped);

    if (stamped.sync.provider === 'firestore') {
      await this.pushToFirestore(stamped);
    } else if (stamped.sync.provider === 'firebase-rtdb') {
      await this.pushToFirebaseRtdb(stamped);
    } else if (stamped.sync.provider === 'rest-api') {
      await this.pushToRestApi(stamped);
    } else {
      this.updateStatus({
        provider: 'local',
        connected: true,
        lastSyncedAt: stamped.updatedAt,
        errorMessage: null,
      });
    }

    return stamped;
  }

  private async canWriteCurrentUser(): Promise<boolean> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return false;
    if (user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) return true;
    const adminPath = `admins/${user.uid}`;
    try {
      const snap = await getDoc(doc(db, 'admins', user.uid));
      return snap.exists();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.GET, adminPath);
      } catch {
        return false;
      }
    }
  }

  public async pushToFirestore(
    config: MosqueConfig
  ): Promise<{ ok: boolean; warning?: string; errorMessage?: string }> {
    const user = auth.currentUser;
    if (!user) {
      const errorMessage =
        'Disimpan lokal. Masuk akun Google Admin di menu Sistem untuk menyiarkan ke TV Android.';
      this.updateStatus({
        provider: 'firestore',
        connected: true,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage,
      });
      return { ok: false, warning: 'not-signed-in', errorMessage };
    }

    const authorized = await this.canWriteCurrentUser();
    if (!authorized) {
      const errorMessage = `Akun ${user.email || 'ini'} belum terdaftar sebagai Admin DKM.`;
      this.updateStatus({
        provider: 'firestore',
        connected: false,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage,
      });
      return { ok: false, warning: 'unauthorized', errorMessage };
    }

    const path = `displays/${DEFAULT_DISPLAY_ID}`;
    const { payload, droppedOversizedImages } = buildFirestoreDisplayPayload(config, user.uid);

    const docRef = doc(db, 'displays', DEFAULT_DISPLAY_ID);
    const writeOnce = async (updatedAtValue: unknown) =>
      setDoc(docRef, {
        ...payload,
        updatedAt: updatedAtValue,
      });

    try {
      await writeOnce(serverTimestamp());
      const now = Date.now();
      this.updateStatus({
        provider: 'firestore',
        connected: true,
        lastSyncedAt: now,
        errorMessage: droppedOversizedImages
          ? 'Gambar base64 besar dilewati untuk sinkronisasi cloud; gunakan URL gambar agar tampil di semua TV.'
          : null,
      });
      return { ok: true, warning: droppedOversizedImages ? 'oversized-image' : undefined };
    } catch (firstErr) {
      let err: unknown = firstErr;
      const firstCode =
        firstErr && typeof firstErr === 'object' && 'code' in firstErr
          ? String((firstErr as { code: unknown }).code)
          : '';
      if (firstCode === 'permission-denied') {
        try {
          await user.getIdToken(true);
          try {
            await writeOnce(serverTimestamp());
          } catch (secondErr) {
            const secondCode =
              secondErr && typeof secondErr === 'object' && 'code' in secondErr
                ? String((secondErr as { code: unknown }).code)
                : '';
            if (secondCode === 'permission-denied') {
              await writeOnce(Timestamp.now());
            } else {
              throw secondErr;
            }
          }
          const now = Date.now();
          this.updateStatus({
            provider: 'firestore',
            connected: true,
            lastSyncedAt: now,
            errorMessage: droppedOversizedImages
              ? 'Gambar base64 besar dilewati untuk sinkronisasi cloud; gunakan URL gambar agar tampil di semua TV.'
              : null,
          });
          return { ok: true, warning: droppedOversizedImages ? 'oversized-image' : undefined };
        } catch (retryErr) {
          err = retryErr;
        }
      }

      const rawCode =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      const rawMsg = err instanceof Error ? err.message : String(err);
      let friendly = rawMsg || 'Gagal mengirim ke Firebase Firestore.';
      if (rawMsg.includes('Quota exceeded')) {
        friendly = 'Kuota harian gratis Firebase Firestore tercapai. Akan reset besok.';
      } else if (rawCode === 'permission-denied' || rawMsg.includes('insufficient permissions')) {
        const ruleIssue = findDisplayRuleViolation(payload, DEFAULT_DISPLAY_ID, user.uid);
        let tokenDiag = 'token=unknown';
        try {
          const tokenRes = await user.getIdTokenResult(false);
          const c = tokenRes.claims;
          const prov =
            c.firebase && typeof c.firebase === 'object' && 'sign_in_provider' in c.firebase
              ? String((c.firebase as { sign_in_provider?: unknown }).sign_in_provider)
              : 'unknown';
          tokenDiag = `jwtEmail=${String(c.email ?? 'none')}, jwtVer=${String(c.email_verified ?? 'none')}, prov=${prov}`;
        } catch {
          tokenDiag = 'token=err';
        }
        let adminRule = 'unknown';
        try {
          await getDocs(query(collection(db, 'admins'), limit(1)));
          adminRule = 'PASS';
        } catch (probeErr) {
          const probeCode =
            probeErr && typeof probeErr === 'object' && 'code' in probeErr
              ? String((probeErr as { code: unknown }).code)
              : 'err';
          adminRule = `FAIL:${probeCode}`;
        }
        let docExists = 'unknown';
        try {
          const snap = await getDoc(docRef);
          docExists = String(snap.exists());
        } catch {
          docExists = 'err';
        }
        friendly = `Izin Firestore ditolak (${rawCode || 'permission-denied'}) [${tokenDiag}, adminRule=${adminRule}, exists=${docExists}, ruleIssue=${ruleIssue ?? 'none'}, uidLen=${user.uid.length}].`;
      } else if (rawCode === 'unavailable' || rawMsg.toLowerCase().includes('offline')) {
        friendly = 'Koneksi ke Firebase Firestore sedang offline/terputus. Periksa internet lalu coba lagi.';
      } else if (rawCode) {
        friendly = `${rawCode}: ${rawMsg}`;
      }
      this.updateStatus({
        provider: 'firestore',
        connected: false,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage: friendly,
      });
      try {
        handleFirestoreError(err, OperationType.WRITE, path);
      } catch {
        // Tetap log penuh ke console lewat handleFirestoreError, kembalikan pesan akurat ke UI
      }
      return { ok: false, errorMessage: friendly };
    }
  }

  public async pullRemote(sync: SyncConfig): Promise<MosqueConfig | null> {
    if (sync.provider === 'firestore') {
      const path = `displays/${DEFAULT_DISPLAY_ID}`;
      try {
        const snap = await getDoc(doc(db, 'displays', DEFAULT_DISPLAY_ID));
        if (!snap.exists()) {
          this.updateStatus({
            provider: 'firestore',
            connected: true,
            lastSyncedAt: this.status.lastSyncedAt,
            errorMessage: null,
          });
          return null;
        }
        const localCurrent = this.loadLocal();
        const merged = normalizeRemoteFirestoreDoc(
          snap.data() as Record<string, unknown>,
          localCurrent
        );
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }
        this.updateStatus({
          provider: 'firestore',
          connected: true,
          lastSyncedAt: Date.now(),
          errorMessage: null,
        });
        this.emitConfig(merged);
        return merged;
      } catch (err) {
        this.updateStatus({
          provider: 'firestore',
          connected: false,
          lastSyncedAt: this.status.lastSyncedAt,
          errorMessage:
            err instanceof Error ? err.message : 'Gagal menarik data Firebase Firestore.',
        });
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          return null;
        }
      }
    }

    if (sync.provider === 'firebase-rtdb') {
      const url = buildFirebaseRtdbUrl(sync);
      if (!url) {
        this.updateStatus({
          provider: 'firebase-rtdb',
          connected: false,
          lastSyncedAt: this.status.lastSyncedAt,
          errorMessage: 'URL Firebase Realtime Database belum valid.',
        });
        return null;
      }
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as unknown;
        if (!data) {
          this.updateStatus({
            provider: 'firebase-rtdb',
            connected: true,
            lastSyncedAt: Date.now(),
            errorMessage: null,
          });
          return null;
        }
        const merged = mergeWithDefaultConfig(data);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }
        this.updateStatus({
          provider: 'firebase-rtdb',
          connected: true,
          lastSyncedAt: Date.now(),
          errorMessage: null,
        });
        this.emitConfig(merged);
        return merged;
      } catch (err) {
        this.updateStatus({
          provider: 'firebase-rtdb',
          connected: false,
          lastSyncedAt: this.status.lastSyncedAt,
          errorMessage: err instanceof Error ? err.message : 'Gagal menarik data Firebase.',
        });
        return null;
      }
    }

    if (sync.provider === 'rest-api') {
      const endpoint = sync.restApi.endpointUrl.trim();
      if (!endpoint || !/^https?:\/\//i.test(endpoint)) {
        this.updateStatus({
          provider: 'rest-api',
          connected: false,
          lastSyncedAt: this.status.lastSyncedAt,
          errorMessage: 'URL endpoint REST API belum valid.',
        });
        return null;
      }
      try {
        const headers: Record<string, string> = {};
        if (sync.restApi.apiKey?.trim()) {
          headers.Authorization = `Bearer ${sync.restApi.apiKey.trim()}`;
        }
        const res = await fetch(endpoint, { headers, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as unknown;
        const merged = mergeWithDefaultConfig(data);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }
        this.updateStatus({
          provider: 'rest-api',
          connected: true,
          lastSyncedAt: Date.now(),
          errorMessage: null,
        });
        this.emitConfig(merged);
        return merged;
      } catch (err) {
        this.updateStatus({
          provider: 'rest-api',
          connected: false,
          lastSyncedAt: this.status.lastSyncedAt,
          errorMessage: err instanceof Error ? err.message : 'Gagal terhubung ke REST API.',
        });
        return null;
      }
    }

    return null;
  }

  private async pushToFirebaseRtdb(config: MosqueConfig): Promise<void> {
    const url = buildFirebaseRtdbUrl(config.sync);
    if (!url) {
      this.updateStatus({
        provider: 'firebase-rtdb',
        connected: false,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage: 'URL Firebase Realtime Database belum diisi.',
      });
      return;
    }
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.updateStatus({
        provider: 'firebase-rtdb',
        connected: true,
        lastSyncedAt: Date.now(),
        errorMessage: null,
      });
    } catch (err) {
      this.updateStatus({
        provider: 'firebase-rtdb',
        connected: false,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage: err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.',
      });
    }
  }

  private async pushToRestApi(config: MosqueConfig): Promise<void> {
    const endpoint = config.sync.restApi.endpointUrl.trim();
    if (!endpoint || !/^https?:\/\//i.test(endpoint)) {
      this.updateStatus({
        provider: 'rest-api',
        connected: false,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage: 'URL REST API belum valid.',
      });
      return;
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (config.sync.restApi.apiKey?.trim()) {
        headers.Authorization = `Bearer ${config.sync.restApi.apiKey.trim()}`;
      }
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers,
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.updateStatus({
        provider: 'rest-api',
        connected: true,
        lastSyncedAt: Date.now(),
        errorMessage: null,
      });
    } catch (err) {
      this.updateStatus({
        provider: 'rest-api',
        connected: false,
        lastSyncedAt: this.status.lastSyncedAt,
        errorMessage: err instanceof Error ? err.message : 'Gagal mengirim ke REST API.',
      });
    }
  }

  public configurePolling(sync: SyncConfig): void {
    this.stopPolling();
    if (typeof window === 'undefined' || sync.provider === 'local') return;

    if (sync.provider === 'firestore') {
      const path = `displays/${DEFAULT_DISPLAY_ID}`;
      this.firestoreUnsub = onSnapshot(
        doc(db, 'displays', DEFAULT_DISPLAY_ID),
        (snapshot) => {
          if (!snapshot.exists()) {
            this.updateStatus({
              provider: 'firestore',
              connected: true,
              lastSyncedAt: this.status.lastSyncedAt,
              errorMessage: null,
            });
            return;
          }
          const localCurrent = this.loadLocal();
          const merged = normalizeRemoteFirestoreDoc(
            snapshot.data() as Record<string, unknown>,
            localCurrent
          );
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          }
          this.updateStatus({
            provider: 'firestore',
            connected: true,
            lastSyncedAt: Date.now(),
            errorMessage: null,
          });
          this.emitConfig(merged);
        },
        (error) => {
          this.updateStatus({
            provider: 'firestore',
            connected: false,
            lastSyncedAt: this.status.lastSyncedAt,
            errorMessage:
              error instanceof Error ? error.message : 'Koneksi live Firestore terganggu.',
          });
          try {
            handleFirestoreError(error, OperationType.GET, path);
          } catch {
            // Jangan menjatuhkan layar TV 24/7; tetap pakai cache lokal offline
          }
        }
      );
      return;
    }

    const intervalSec =
      sync.provider === 'rest-api'
        ? Math.max(5, sync.restApi.pollIntervalSeconds || 15)
        : 10;

    void this.pullRemote(sync);
    this.pollTimer = window.setInterval(() => {
      void this.pullRemote(sync);
    }, intervalSec * 1000);
  }

  public stopPolling(): void {
    if (this.firestoreUnsub) {
      this.firestoreUnsub();
      this.firestoreUnsub = null;
    }
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  public resetToDefault(): Promise<MosqueConfig> {
    return this.save(safeClone(DEFAULT_MOSQUE_CONFIG));
  }
}

export const syncService = new SyncService();
