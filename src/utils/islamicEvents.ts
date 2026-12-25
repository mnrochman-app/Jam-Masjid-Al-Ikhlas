import type { IslamicEventItem } from '../types/mosque';

export interface EventCountdownParts {
  id: string;
  title: string;
  subtitle: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

/**
 * Menghitung sisa waktu (Hari, Jam, Menit, Detik) menuju tanggal target
 * (format YYYY-MM-DD pada pukul 00:00 WIB / UTC+7).
 */
export function calculateEventCountdown(
  event: IslamicEventItem,
  now: Date,
  timezoneOffsetHours = 7
): EventCountdownParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(event.targetDate.trim());
  if (!match) {
    return {
      id: event.id,
      title: event.title,
      subtitle: event.subtitle,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPast: true,
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const targetUtcMs =
    Date.UTC(year, month - 1, day, 0, 0, 0, 0) - timezoneOffsetHours * 3600_000;
  const diffSec = Math.floor((targetUtcMs - now.getTime()) / 1000);

  if (diffSec <= 0) {
    return {
      id: event.id,
      title: event.title,
      subtitle: event.subtitle,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPast: true,
    };
  }

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  return {
    id: event.id,
    title: event.title,
    subtitle: event.subtitle,
    days,
    hours,
    minutes,
    seconds,
    isPast: false,
  };
}

/**
 * Mengekstrak Video ID YouTube (11 karakter) dari URL penuh (watch, youtu.be, embed, live, shorts)
 * atau ID langsung. Mengembalikan null jika format tidak valid.
 */
export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const regex of patterns) {
    const m = regex.exec(trimmed);
    if (m?.[1]) return m[1];
  }

  return null;
}

export function buildYouTubeEmbedUrl(
  videoUrlOrId: string,
  autoplay = true,
  mute = true
): string | null {
  const id = extractYouTubeId(videoUrlOrId);
  if (!id) return null;
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    mute: mute ? '1' : '0',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}
