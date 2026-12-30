import { calculateClockAngles } from '../../utils/clockAngles';

interface AnalogClockProps {
  clockHHMMSS: string;
  sizeClassName?: string;
}

const CX = 160;
const CY = 160;
const DIAL_RADIUS = 148;
const TICK_OUTER = 136;
const NUMERAL_RADIUS = 108;

const TICKS = Array.from({ length: 60 }, (_, idx) => {
  const isHour = idx % 5 === 0;
  const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
  const inner = isHour ? TICK_OUTER - 12 : TICK_OUTER - 5;
  return {
    idx,
    isHour,
    x1: CX + Math.cos(angleRad) * inner,
    y1: CY + Math.sin(angleRad) * inner,
    x2: CX + Math.cos(angleRad) * TICK_OUTER,
    y2: CY + Math.sin(angleRad) * TICK_OUTER,
  };
});

const NUMERALS = Array.from({ length: 12 }, (_, idx) => {
  const value = idx === 0 ? 12 : idx;
  const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
  return {
    value,
    isCardinal: value % 3 === 0,
    x: CX + Math.cos(angleRad) * NUMERAL_RADIUS,
    y: CY + Math.sin(angleRad) * NUMERAL_RADIUS,
  };
});

/**
 * Jam analog SVG murni untuk layar Mode Sholat.
 * Lengkap dengan jarum jam, menit, detik, penanda 60 menit, dan angka 1–12.
 * Menggunakan atribut SVG `transform="rotate(...)"` agar kompatibel 100% di Smart TV lama.
 */
export function AnalogClock({
  clockHHMMSS,
  sizeClassName = 'h-[310px] w-[310px] sm:h-[360px] sm:w-[360px] lg:h-[390px] lg:w-[390px]',
}: AnalogClockProps) {
  const { hourAngle, minuteAngle, secondAngle } = calculateClockAngles(clockHHMMSS);

  return (
    <div
      className={`relative flex items-center justify-center ${sizeClassName}`}
      data-testid="sholat-analog-clock"
      data-hour-angle={hourAngle.toFixed(2)}
      data-minute-angle={minuteAngle.toFixed(2)}
      data-second-angle={secondAngle.toFixed(2)}
      aria-label={`Jam analog menunjukkan pukul ${clockHHMMSS} WIB`}
    >
      <svg
        viewBox="0 0 320 320"
        className="h-full w-full"
        role="img"
        aria-label={`Pukul ${clockHHMMSS} WIB`}
      >
        <defs>
          <radialGradient id="sholat-dial-bg" cx="50%" cy="45%" r="58%">
            <stop offset="0%" stopColor="#0E201B" />
            <stop offset="68%" stopColor="#081411" />
            <stop offset="100%" stopColor="#040A08" />
          </radialGradient>
        </defs>

        {/* Bingkai luar lembut agar tenang namun jelas terlihat di masjid */}
        <circle
          cx={CX}
          cy={CY}
          r={DIAL_RADIUS + 5}
          fill="none"
          stroke="rgba(212, 175, 55, 0.28)"
          strokeWidth="2"
        />
        <circle
          cx={CX}
          cy={CY}
          r={DIAL_RADIUS}
          fill="url(#sholat-dial-bg)"
          stroke="rgba(167, 243, 208, 0.20)"
          strokeWidth="1.5"
        />
        <circle
          cx={CX}
          cy={CY}
          r={DIAL_RADIUS - 6}
          fill="none"
          stroke="rgba(212, 175, 55, 0.14)"
          strokeWidth="1"
        />

        {/* Penanda 60 menit & 12 jam */}
        {TICKS.map((t) => (
          <line
            key={t.idx}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.isHour ? 'rgba(212, 175, 55, 0.72)' : 'rgba(226, 232, 240, 0.26)'}
            strokeWidth={t.isHour ? 3 : 1.2}
            strokeLinecap="round"
          />
        ))}

        {/* Angka jam 1–12 */}
        {NUMERALS.map((n) => (
          <text
            key={n.value}
            x={n.x}
            y={n.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill={n.isCardinal ? 'rgba(241, 245, 244, 0.86)' : 'rgba(203, 213, 225, 0.62)'}
            fontSize={n.isCardinal ? '22' : '17'}
            fontWeight={n.isCardinal ? '700' : '500'}
            style={{ fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' }}
          >
            {n.value}
          </text>
        ))}

        {/* Ornamen tipis "WIB" di bagian bawah dial */}
        <text
          x={CX}
          y={CY + 58}
          textAnchor="middle"
          fill="rgba(212, 175, 55, 0.58)"
          fontSize="11"
          fontWeight="600"
          letterSpacing="2.5"
          style={{ fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' }}
        >
          WIB
        </text>

        {/* Jarum Jam */}
        <g transform={`rotate(${hourAngle} ${CX} ${CY})`} data-testid="clock-hand-hour">
          <line
            x1={CX}
            y1={CY + 14}
            x2={CX}
            y2={CY - 70}
            stroke="#DCE7E3"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
        </g>

        {/* Jarum Menit */}
        <g transform={`rotate(${minuteAngle} ${CX} ${CY})`} data-testid="clock-hand-minute">
          <line
            x1={CX}
            y1={CY + 18}
            x2={CX}
            y2={CY - 104}
            stroke="#F1F5F4"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
        </g>

        {/* Jarum Detik */}
        <g transform={`rotate(${secondAngle} ${CX} ${CY})`} data-testid="clock-hand-second">
          <line
            x1={CX}
            y1={CY + 26}
            x2={CX}
            y2={CY - 118}
            stroke="#D4AF37"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx={CX} cy={CY + 22} r="3.5" fill="#D4AF37" />
        </g>

        {/* Poros Tengah */}
        <circle cx={CX} cy={CY} r="8" fill="#D4AF37" />
        <circle cx={CX} cy={CY} r="3.2" fill="#07120F" />
      </svg>
    </div>
  );
}
