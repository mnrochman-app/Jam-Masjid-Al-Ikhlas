/**
 * Utilitas pemformatan Rupiah, kompresi gambar Canvas (agar aman di LocalStorage),
 * serta peringatan suara lembut (Web Audio API) untuk menjelang adzan/iqamah.
 */

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(safe);
  } catch {
    const sign = safe < 0 ? '-' : '';
    const digits = Math.abs(safe).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${sign}Rp ${digits}`;
  }
}

export function formatTimeAgoId(timestamp: number | null): string {
  if (!timestamp) return 'Belum tersinkron';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 5) return 'Baru saja';
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  return `${diffHour} jam lalu`;
}

/**
 * Mengompresi file gambar unggahan pengurus (logo / poster / QRIS) menggunakan HTML Canvas
 * menjadi data URL JPEG/WebP berukuran kecil agar hemat kuota LocalStorage & sinkronisasi.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1280,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di perangkat ini.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        // Pertahankan PNG jika gambar transparan kecil (logo/QRIS), selain itu JPEG terkompresi
        const isTransparentAsset = file.type === 'image/png' && maxWidth <= 600;
        const mime = isTransparentAsset ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mime, quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Memutar nada lembut (chime) singkat menggunakan Web Audio API tanpa file MP3 eksternal.
 */
export function playAlertChime(variant: 'pre-adzan' | 'adzan' | 'iqamah' = 'pre-adzan'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const notes =
      variant === 'adzan'
        ? [523.25, 659.25, 783.99] // C5 - E5 - G5 tenang
        : variant === 'iqamah'
          ? [659.25, 659.25, 880] // E5 - E5 - A5 tegas lembut
          : [587.33, 659.25]; // D5 - E5 peringatan halus

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.28);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.28 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.28);
      osc.stop(now + idx * 0.28 + 0.6);
    });
  } catch {
    // Abaikan jika browser memblokir autoplay audio sebelum interaksi pertama
  }
}

export function generateId(prefix = 'item'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getAdminPairingUrl(): string {
  if (typeof window === 'undefined') return '#/admin';
  const base = window.location.href.split('#')[0];
  return `${base}#/admin`;
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Pengganti aman untuk `structuredClone` agar kompatibel dengan browser Smart TV lama
 * (Samsung Tizen, LG webOS, Android TV WebView versi lawas).
 */
export function safeClone<T>(value: T): T {
  if (value === undefined || value === null || typeof value !== 'object') {
    return value;
  }
  return JSON.parse(JSON.stringify(value)) as T;
}
