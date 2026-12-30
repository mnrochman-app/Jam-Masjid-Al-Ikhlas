export interface ClockHandAngles {
  hours: number;
  minutes: number;
  seconds: number;
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
}

/**
 * Menghitung sudut rotasi jarum jam, menit, dan detik (0–360°) dari string waktu WIB `HH:MM:SS`.
 * Menggunakan string waktu yang sudah disesuaikan zona waktu masjid agar akurat di Smart TV.
 */
export function calculateClockAngles(clockHHMMSS: string): ClockHandAngles {
  const parts = clockHHMMSS.split(':').map((v) => Number.parseInt(v, 10));
  const rawH = Number.isFinite(parts[0]) ? parts[0] : 0;
  const rawM = Number.isFinite(parts[1]) ? parts[1] : 0;
  const rawS = Number.isFinite(parts[2]) ? parts[2] : 0;

  const hours = ((rawH % 24) + 24) % 24;
  const minutes = Math.max(0, Math.min(59, rawM));
  const seconds = Math.max(0, Math.min(59, rawS));

  const secondAngle = seconds * 6;
  const minuteAngle = (minutes + seconds / 60) * 6;
  const hourAngle = ((hours % 12) + minutes / 60 + seconds / 3600) * 30;

  return {
    hours,
    minutes,
    seconds,
    hourAngle,
    minuteAngle,
    secondAngle,
  };
}
