/**
 * Polyfill ringan untuk browser Smart TV lama (Samsung Tizen, LG webOS, Android TV WebView < 98)
 * yang belum memiliki fungsi bawaan `structuredClone`.
 * Diimpor paling pertama di `main.tsx` agar berjalan sebelum modul aplikasi dan SDK lain.
 */
const rootScope: Record<string, unknown> | undefined =
  typeof globalThis !== 'undefined'
    ? (globalThis as unknown as Record<string, unknown>)
    : typeof window !== 'undefined'
      ? (window as unknown as Record<string, unknown>)
      : undefined;

if (rootScope && typeof rootScope.structuredClone !== 'function') {
  rootScope.structuredClone = function structuredCloneFallback<T>(value: T): T {
    if (value === undefined || value === null || typeof value !== 'object') {
      return value;
    }
    return JSON.parse(JSON.stringify(value)) as T;
  };
}
