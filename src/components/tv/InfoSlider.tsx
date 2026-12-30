import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Landmark, MapPin, Phone, Play, UserRound } from 'lucide-react';
import type { TVThemePalette } from '../../data/themes';
import type { ContactPerson, FridayOfficers, InfoSlide } from '../../types/mosque';
import { formatRupiah } from '../../utils/formatters';
import { buildYouTubeEmbedUrl } from '../../utils/islamicEvents';

interface InfoSliderProps {
  slides: InfoSlide[];
  globalDurationSeconds: number;
  fridayOfficers: FridayOfficers;
  contacts?: ContactPerson[];
  theme: TVThemePalette;
  mosqueName: string;
}

export function InfoSlider({
  slides,
  globalDurationSeconds,
  fridayOfficers,
  contacts = [],
  theme,
  mosqueName,
}: InfoSliderProps) {
  const activeSlides = useMemo(
    () =>
      slides
        .filter((s) => s.active)
        .sort((a, b) => a.order - b.order),
    [slides]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});

  const safeIndex = activeSlides.length > 0 ? currentIndex % activeSlides.length : 0;
  const activeSlide = activeSlides[safeIndex];
  const slideDurationSec = Math.max(
    5,
    Math.min(60, activeSlide?.durationSeconds || globalDurationSeconds || 10)
  );

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = window.setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, slideDurationSec * 1000);
    return () => window.clearTimeout(timer);
  }, [activeSlides.length, safeIndex, slideDurationSec]);

  if (!activeSlide) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center rounded-2xl border p-10 text-center"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.surfaceBorder,
        }}
      >
        <p className="text-3xl font-semibold" style={{ color: theme.textPrimary }}>
          {mosqueName}
        </p>
        <p className="mt-3 text-lg" style={{ color: theme.textSecondary }}>
          Tambahkan atau aktifkan slide informasi melalui panel Remote Control Admin.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="Informasi dan Pengumuman Masjid"
      className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border shadow-md backdrop-blur-md"
      style={{
        background: theme.isLight
          ? 'linear-gradient(145deg, rgba(255,255,255,0.92) 0%, rgba(232,248,244,0.90) 55%, rgba(254,246,224,0.88) 100%)'
          : theme.surface,
        borderColor: theme.surfaceBorder,
      }}
    >
      {/* Konten Slide Aktif */}
      <div
        key={activeSlide.id}
        className="relative flex-1 overflow-hidden transition-opacity duration-500"
      >
        {activeSlide.type === 'poster' && (
          <div className="relative h-full w-full">
            {activeSlide.imageUrl && !imgErrorIds[activeSlide.id] ? (
              <img
                src={activeSlide.imageUrl}
                alt={activeSlide.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setImgErrorIds((prev) => ({ ...prev, [activeSlide.id]: true }))
                }
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="h-full w-full"
                style={{ background: theme.bgGradient }}
              />
            )}
            {/* Measured dark scrim untuk kontras teks >= 4.5:1 */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
            <div className="absolute inset-x-0 bottom-0 p-7 lg:p-10">
              {activeSlide.caption && (
                <p
                  className="mb-2 text-sm font-semibold tracking-wider lg:text-base"
                  style={{ color: theme.isLight ? '#5EEAD4' : theme.accentBright }}
                >
                  {activeSlide.caption}
                </p>
              )}
              <h2 className="max-w-3xl text-3xl font-bold leading-tight text-white [text-wrap:balance] lg:text-5xl">
                {activeSlide.title}
              </h2>
              {activeSlide.subtitle && (
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-200 lg:text-xl">
                  {activeSlide.subtitle}
                </p>
              )}
            </div>
          </div>
        )}

        {activeSlide.type === 'kajian' && (
          <div className="relative flex h-full w-full flex-col justify-between p-8 lg:p-12">
            {activeSlide.backgroundUrl && !imgErrorIds[activeSlide.id] && (
              <>
                <img
                  src={activeSlide.backgroundUrl}
                  alt={activeSlide.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrorIds((prev) => ({ ...prev, [activeSlide.id]: true }))
                  }
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/75 to-black/50" />
              </>
            )}
            <div className="relative z-10 flex h-full flex-col justify-center">
              <p
                className="text-sm font-semibold tracking-wider lg:text-base"
                style={{ color: theme.isLight ? '#5EEAD4' : theme.accentBright }}
              >
                Agenda Kajian &amp; Kegiatan
              </p>
              <h2
                className="mt-3 max-w-3xl text-3xl font-bold leading-tight [text-wrap:balance] lg:text-5xl"
                style={{ color: '#FFFFFF' }}
              >
                {activeSlide.title}
              </h2>

              <div className="mt-7 grid max-w-2xl gap-4 border-t pt-6 text-base lg:text-xl" style={{ borderColor: `${theme.accent}44` }}>
                <div className="flex items-center gap-3.5 text-white">
                  <UserRound className="h-6 w-6 shrink-0" style={{ color: theme.accentBright }} aria-hidden="true" />
                  <span className="font-semibold">{activeSlide.speaker}</span>
                </div>
                <div className="flex items-center gap-3.5 text-slate-100">
                  <CalendarDays className="h-6 w-6 shrink-0" style={{ color: theme.accentBright }} aria-hidden="true" />
                  <span>{activeSlide.scheduleLabel}</span>
                </div>
                <div className="flex items-center gap-3.5 text-slate-200">
                  <MapPin className="h-6 w-6 shrink-0" style={{ color: theme.accentBright }} aria-hidden="true" />
                  <span>{activeSlide.location}</span>
                </div>
              </div>

              {activeSlide.notes && (
                <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 lg:text-lg">
                  {activeSlide.notes}
                </p>
              )}
            </div>
          </div>
        )}

        {activeSlide.type === 'finance' && (() => {
          const closingBalance =
            activeSlide.openingBalance + activeSlide.income - activeSlide.expense;
          const incomeLabel = theme.isLight ? '#15803D' : '#86EFAC';
          const incomeVal = theme.isLight ? '#166534' : '#BBF7D0';
          const expenseLabel = theme.isLight ? '#B91C1C' : '#FCA5A5';
          const expenseVal = theme.isLight ? '#991B1B' : '#FECACA';
          return (
            <div className="flex h-full w-full flex-col justify-center p-8 lg:p-12">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-5" style={{ borderColor: theme.surfaceBorder }}>
                <div>
                  <p
                    className="text-sm font-semibold tracking-wider lg:text-base"
                    style={{ color: theme.accentBright }}
                  >
                    Transparansi Keuangan Masjid
                  </p>
                  <h2
                    className="mt-1.5 text-3xl font-bold lg:text-4xl"
                    style={{ color: theme.textPrimary }}
                  >
                    {activeSlide.title}
                  </h2>
                </div>
                <p className="text-sm lg:text-base" style={{ color: theme.textMuted }}>
                  {activeSlide.periodLabel}
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="border-b pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4" style={{ borderColor: theme.surfaceBorder }}>
                  <div className="text-sm lg:text-base" style={{ color: theme.textMuted }}>
                    Saldo Awal
                  </div>
                  <div className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums lg:text-[1.45rem] xl:text-[1.7rem]" style={{ color: theme.textPrimary }}>
                    {formatRupiah(activeSlide.openingBalance)}
                  </div>
                </div>
                <div className="border-b pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4" style={{ borderColor: theme.surfaceBorder }}>
                  <div className="text-sm lg:text-base" style={{ color: incomeLabel }}>
                    Pemasukan
                  </div>
                  <div className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums lg:text-[1.45rem] xl:text-[1.7rem]" style={{ color: incomeVal }}>
                    +{formatRupiah(activeSlide.income)}
                  </div>
                </div>
                <div>
                  <div className="text-sm lg:text-base" style={{ color: expenseLabel }}>
                    Pengeluaran
                  </div>
                  <div className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums lg:text-[1.45rem] xl:text-[1.7rem]" style={{ color: expenseVal }}>
                    -{formatRupiah(activeSlide.expense)}
                  </div>
                </div>
              </div>

              <div
                className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-7 py-5"
                style={{
                  backgroundColor: theme.accentSoft,
                  borderColor: `${theme.accent}66`,
                }}
              >
                <span className="text-lg font-medium lg:text-xl" style={{ color: theme.textSecondary }}>
                  Saldo Akhir Kas
                </span>
                <span
                  className="text-3xl font-bold tabular-nums lg:text-4xl"
                  style={{ color: theme.accent }}
                >
                  {formatRupiah(closingBalance)}
                </span>
              </div>

              {activeSlide.note && (
                <p className="mt-6 max-w-3xl text-sm leading-relaxed lg:text-base" style={{ color: theme.textMuted }}>
                  {activeSlide.note}
                </p>
              )}
            </div>
          );
        })()}

        {activeSlide.type === 'donation' && (
          <div className="flex h-full w-full flex-col justify-between px-7 py-6 lg:px-10 lg:py-7">
            <div className="grid min-h-0 flex-1 items-center gap-6 md:grid-cols-[1fr_210px] lg:gap-8 lg:grid-cols-[1fr_230px]">
              <div className="flex min-w-0 flex-col justify-center">
                <p
                  className="text-xs font-semibold tracking-wider lg:text-sm"
                  style={{ color: theme.accentBright }}
                >
                  {activeSlide.programLabel}
                </p>
                <h2
                  className="mt-1 text-2xl font-bold leading-tight lg:text-4xl"
                  style={{ color: theme.textPrimary }}
                >
                  {activeSlide.title}
                </h2>

                <div
                  className="mt-4 space-y-1.5 border-t pt-4"
                  style={{ borderColor: theme.surfaceBorder }}
                >
                  <div className="flex items-center gap-2.5 text-sm font-medium lg:text-lg" style={{ color: theme.textSecondary }}>
                    <Landmark className="h-5 w-5 shrink-0" style={{ color: theme.accentBright }} aria-hidden="true" />
                    <span>{activeSlide.bankName}</span>
                  </div>
                  <div
                    className="text-3xl font-bold tracking-wide tabular-nums lg:text-[42px] lg:leading-tight"
                    style={{ color: theme.accent }}
                  >
                    {activeSlide.accountNumber}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm lg:text-base" style={{ color: theme.textSecondary }}>
                    <span>a/n {activeSlide.accountHolder}</span>
                    {activeSlide.nmid && (
                      <>
                        <span aria-hidden="true" style={{ color: theme.textMuted }}>·</span>
                        <span className="text-xs font-medium tabular-nums lg:text-sm" style={{ color: theme.textMuted }}>
                          NMID: {activeSlide.nmid}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {activeSlide.note && (
                  <p className="mt-3 max-w-lg text-xs leading-relaxed lg:text-sm" style={{ color: theme.textMuted }}>
                    {activeSlide.note}
                  </p>
                )}
              </div>

              {/* Slot QRIS Resmi (beri ruang atas agar tidak tertutup badge Remote HP) */}
              <div className="flex flex-col items-center justify-center xl:pt-12">
                <div
                  className="flex aspect-[3/4] w-40 items-center justify-center overflow-hidden rounded-2xl border p-1.5 shadow-sm lg:w-48"
                  style={{
                    backgroundColor: activeSlide.qrisImageUrl
                      ? '#FFFFFF'
                      : theme.isLight
                        ? 'rgba(13, 122, 117, 0.05)'
                        : 'rgba(255,255,255,0.04)',
                    borderColor: theme.isLight ? 'rgba(15, 23, 42, 0.14)' : theme.surfaceBorder,
                  }}
                >
                  {activeSlide.qrisImageUrl && !imgErrorIds[activeSlide.id] ? (
                    <img
                      src={activeSlide.qrisImageUrl}
                      alt={`QRIS Infaq ${activeSlide.accountHolder}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrorIds((prev) => ({ ...prev, [activeSlide.id]: true }))
                      }
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="px-4 text-center">
                      <div className="text-lg font-semibold" style={{ color: theme.accent }}>
                        Slot QRIS
                      </div>
                      <p className="mt-2 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                        Unggah gambar QRIS resmi masjid melalui panel Admin → Slider.
                      </p>
                    </div>
                  )}
                </div>
                <span className="mt-2 text-[11px] font-semibold tracking-wider" style={{ color: theme.textMuted }}>
                  Scan Infaq Digital QRIS
                </span>
              </div>
            </div>

            {/* Baris Kontak Person DKM */}
            {contacts.length > 0 && (
              <div
                className="mt-3 shrink-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-xs lg:text-[13px]"
                style={{ borderColor: theme.surfaceBorder }}
                data-testid="donation-contacts"
              >
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 font-semibold"
                  style={{ color: theme.accent }}
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Contact Person:</span>
                </span>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5" style={{ color: theme.textSecondary }}>
                  {contacts.map((c, idx) => (
                    <span key={c.id} className="inline-flex items-center gap-1 whitespace-nowrap">
                      {idx > 0 && (
                        <span className="mr-1.5" aria-hidden="true" style={{ color: theme.textMuted }}>
                          ·
                        </span>
                      )}
                      <span>{c.name}:</span>
                      <strong className="font-semibold tabular-nums" style={{ color: theme.textPrimary }}>
                        {c.phone}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeSlide.type === 'friday-officers' && (
          <div className="flex h-full w-full flex-col justify-center p-8 lg:p-12">
            <p
              className="text-sm font-semibold tracking-wider lg:text-base"
              style={{ color: theme.accentBright }}
            >
              {fridayOfficers.dateLabel || "Jum'at Pekan Ini"}
            </p>
            <h2
              className="mt-2 text-3xl font-bold lg:text-5xl"
              style={{ color: theme.textPrimary }}
            >
              {activeSlide.title}
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {[
                { role: 'Khatib', name: fridayOfficers.khatib },
                { role: 'Imam', name: fridayOfficers.imam },
                { role: 'Muadzin', name: fridayOfficers.muadzin },
                { role: 'Bilal', name: fridayOfficers.bilal },
              ].map((person) => (
                <div
                  key={person.role}
                  className="border-t pt-4"
                  style={{ borderColor: theme.surfaceBorder }}
                >
                  <div className="text-sm font-medium" style={{ color: theme.accent }}>
                    {person.role}
                  </div>
                  <div className="mt-1 text-xl font-semibold lg:text-2xl" style={{ color: theme.textPrimary }}>
                    {person.name || '—'}
                  </div>
                </div>
              ))}
            </div>

            {activeSlide.note && (
              <p className="mt-7 text-base" style={{ color: theme.textMuted }}>
                {activeSlide.note}
              </p>
            )}
          </div>
        )}

        {activeSlide.type === 'quote' && (
          <div className="flex h-full w-full flex-col items-center justify-center px-8 py-10 text-center lg:px-16">
            <p
              className="text-sm font-semibold tracking-widest lg:text-base"
              style={{ color: theme.accent }}
            >
              {activeSlide.categoryLabel || 'Mutiara Al-Qur’an & Hadits'}
            </p>
            <div
              className="my-5 h-px w-20"
              style={{ backgroundColor: `${theme.accent}77` }}
              aria-hidden="true"
            />
            <p
              className="font-arabic max-w-4xl text-3xl leading-[2] lg:text-5xl"
              style={{ color: theme.textPrimary }}
            >
              {activeSlide.arabicText}
            </p>
            <p
              className="mt-6 max-w-3xl text-lg leading-relaxed lg:text-2xl"
              style={{ color: theme.textSecondary }}
            >
              {activeSlide.translation}
            </p>
            <p
              className="mt-4 text-sm font-medium tracking-wide lg:text-base"
              style={{ color: theme.accent }}
            >
              {activeSlide.source}
            </p>
          </div>
        )}

        {activeSlide.type === 'youtube' && (() => {
          const embedUrl = buildYouTubeEmbedUrl(
            activeSlide.youtubeUrl,
            true,
            activeSlide.mute !== false
          );
          return (
            <div className="relative h-full w-full bg-slate-950">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={activeSlide.title}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
                  {activeSlide.fallbackImageUrl && !imgErrorIds[activeSlide.id] && (
                    <img
                      src={activeSlide.fallbackImageUrl}
                      alt={activeSlide.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrorIds((prev) => ({ ...prev, [activeSlide.id]: true }))
                      }
                      className="absolute inset-0 h-full w-full object-cover opacity-45"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/55" />
                  <div className="relative z-10 flex max-w-2xl flex-col items-center px-8 text-center">
                    <div
                      className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-white/15 backdrop-blur-md"
                      aria-hidden="true"
                    >
                      <Play className="ml-1 h-9 w-9 fill-white text-white" />
                    </div>
                    <h2 className="mt-6 text-3xl font-bold text-white lg:text-4xl">
                      {activeSlide.title}
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-slate-200 lg:text-lg">
                      {activeSlide.subtitle ||
                        'Masukkan tautan YouTube Live atau video kajian melalui panel Admin → Slider.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Footer Slider: Indikator halaman & Progress bar GPU scaleX */}
      <div
        className="relative z-10 flex items-center justify-between gap-4 border-t px-6 py-2.5"
        style={{
          backgroundColor: theme.surfaceStrong,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="text-xs font-medium tabular-nums" style={{ color: theme.textMuted }}>
          {safeIndex + 1} / {activeSlides.length}
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{activeSlide.title}</span>
        </div>

        <div className="flex items-center gap-1.5" aria-label="Navigasi Slide">
          {activeSlides.map((s, idx) => {
            const active = idx === safeIndex;
            const inactiveDot = theme.isLight
              ? 'rgba(15, 23, 42, 0.18)'
              : 'rgba(255,255,255,0.22)';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Tampilkan slide ${idx + 1}: ${s.title}`}
                className="h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: active ? '28px' : '8px',
                  backgroundColor: active ? theme.accent : inactiveDot,
                }}
              />
            );
          })}
        </div>

        {/* Garis progres durasi slide aktif */}
        <div
          key={`${activeSlide.id}-${safeIndex}-${slideDurationSec}`}
          className="animate-slide-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
          style={{
            backgroundColor: theme.accentBright,
            animationDuration: `${slideDurationSec}s`,
          }}
        />
      </div>
    </section>
  );
}
