import { useState } from 'react';
import { ArrowLeft, Delete, Lock } from 'lucide-react';
import { MosqueLogo } from '../tv/MosqueLogo';

interface AdminPinGateProps {
  expectedPin: string;
  mosqueName: string;
  logoUrl: string;
  onSuccess: () => void;
  onBackToTv: () => void;
}

export function AdminPinGate({
  expectedPin,
  mosqueName,
  logoUrl,
  onSuccess,
  onBackToTv,
}: AdminPinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const maxLen = Math.max(4, expectedPin.length);

  const submitPin = (candidate: string) => {
    if (candidate === expectedPin) {
      setError(null);
      onSuccess();
      return;
    }
    setError('PIN tidak sesuai. Silakan coba kembali.');
    setPin('');
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= maxLen) return;
    const next = pin + digit;
    setPin(next);
    setError(null);
    if (next.length === expectedPin.length) {
      window.setTimeout(() => submitPin(next), 120);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#041613] px-5 py-8 text-slate-100">
      <div className="w-full max-w-sm rounded-3xl border border-emerald-200/15 bg-[#09211C] p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <MosqueLogo
            logoUrl={logoUrl}
            mosqueName={mosqueName}
            accentColor="#D4AF37"
            sizeClass="h-14 w-14"
          />
          <h1 className="mt-4 text-xl font-semibold text-white">Remote Control Admin</h1>
          <p className="mt-1 text-xs text-slate-400">{mosqueName}</p>
        </div>

        {/* Input aksesibel untuk keyboard & pengetesan */}
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            submitPin(pin);
          }}
        >
          <label htmlFor="admin-pin-input" className="sr-only">
            Masukkan PIN Admin
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPin(digits);
                  setError(null);
                }}
                placeholder="Masukkan PIN"
                className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#051713] pl-10 pr-4 text-center text-lg font-semibold tracking-[0.4em] text-white placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-500 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453] whitespace-nowrap shrink-0"
            >
              Masuk
            </button>
          </div>
          {error && (
            <p className="mt-2.5 text-center text-xs font-medium text-rose-300" role="alert">
              {error}
            </p>
          )}
        </form>

        {/* Numpad ramah sentuh untuk HP */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="flex min-h-[52px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xl font-semibold text-white transition-colors hover:bg-white/10 active:scale-95"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={onBackToTv}
            aria-label="Kembali ke Layar TV"
            className="flex min-h-[52px] items-center justify-center rounded-xl border border-white/10 text-xs font-medium text-slate-300 hover:bg-white/5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="flex min-h-[52px] items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xl font-semibold text-white transition-colors hover:bg-white/10 active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus digit PIN"
            className="flex min-h-[52px] items-center justify-center rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
          >
            <Delete className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-500">
          PIN bawaan demo: 1234 (dapat diubah di menu Pengaturan).
        </p>
      </div>
    </div>
  );
}
