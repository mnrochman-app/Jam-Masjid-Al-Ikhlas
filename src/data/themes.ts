import type { ThemeId } from '../types/mosque';

export interface TVThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  isLight: boolean;
  bgGradient: string;
  surface: string;
  surfaceStrong: string;
  surfaceBorder: string;
  accent: string;
  accentBright: string;
  accentSoft: string;
  accentText: string;
  clockColor: string;
  countdownCardBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  tickerBg: string;
  patternStroke: string;
  previewSwatches: [string, string, string];
}

export const TV_THEMES: Record<ThemeId, TVThemePalette> = {
  'bright-emerald': {
    id: 'bright-emerald',
    name: 'Oasis Emerald Ceria',
    description: 'Nuansa segar hijau mint, biru langit lembut, dan emas hangat yang cerah & ramah.',
    isLight: true,
    bgGradient:
      'radial-gradient(circle at 12% 10%, rgba(254, 240, 185, 0.72) 0%, transparent 45%), radial-gradient(circle at 90% 88%, rgba(167, 243, 208, 0.75) 0%, transparent 48%), linear-gradient(135deg, #D5F3EB 0%, #E1F3F9 52%, #FDF2D8 100%)',
    surface: 'rgba(255, 255, 255, 0.88)',
    surfaceStrong: 'rgba(255, 255, 255, 0.92)',
    surfaceBorder: 'rgba(13, 138, 126, 0.16)',
    accent: '#0B8579',
    accentBright: '#D98E14',
    accentSoft: 'rgba(11, 133, 121, 0.11)',
    accentText: '#FFFFFF',
    clockColor: '#0A7E73',
    countdownCardBg: 'linear-gradient(135deg, #0D9488 0%, #0F766E 52%, #0E6B7B 100%)',
    textPrimary: '#0F2A2E',
    textSecondary: '#2C4A4E',
    textMuted: '#587478',
    tickerBg: 'rgba(255, 255, 255, 0.94)',
    patternStroke: 'rgba(13, 148, 136, 0.085)',
    previewSwatches: ['#D5F3EB', '#0D9488', '#E59F24'],
  },
  'emerald-gold': {
    id: 'emerald-gold',
    name: 'Emerald Royal Gold',
    description: 'Hijau zamrud gelap berpadu aksen emas hangat khas masjid kontemporer.',
    isLight: false,
    bgGradient: 'linear-gradient(145deg, #041A16 0%, #072720 48%, #0A3129 100%)',
    surface: 'rgba(8, 38, 31, 0.72)',
    surfaceStrong: 'rgba(6, 29, 24, 0.88)',
    surfaceBorder: 'rgba(212, 175, 55, 0.22)',
    accent: '#D4AF37',
    accentBright: '#F3D06B',
    accentSoft: 'rgba(212, 175, 55, 0.14)',
    accentText: '#071F1A',
    clockColor: '#F8FAFC',
    countdownCardBg: 'linear-gradient(160deg, #051F1A 0%, #0A3129 100%)',
    textPrimary: '#F8FAFC',
    textSecondary: '#D8E3DF',
    textMuted: '#93ABA4',
    tickerBg: '#031411',
    patternStroke: 'rgba(212, 175, 55, 0.065)',
    previewSwatches: ['#041A16', '#0A3129', '#D4AF37'],
  },
  'midnight-sapphire': {
    id: 'midnight-sapphire',
    name: 'Midnight Sapphire',
    description: 'Biru safir malam yang tenang dengan sentuhan perak hangat & champagne.',
    isLight: false,
    bgGradient: 'linear-gradient(145deg, #071224 0%, #0C1E3A 52%, #112A4E 100%)',
    surface: 'rgba(13, 30, 56, 0.74)',
    surfaceStrong: 'rgba(9, 21, 41, 0.88)',
    surfaceBorder: 'rgba(224, 192, 128, 0.22)',
    accent: '#E0C080',
    accentBright: '#F5DFAA',
    accentSoft: 'rgba(224, 192, 128, 0.14)',
    accentText: '#081426',
    clockColor: '#F8FAFC',
    countdownCardBg: 'linear-gradient(160deg, #08152B 0%, #102647 100%)',
    textPrimary: '#F8FAFC',
    textSecondary: '#D6DFEC',
    textMuted: '#8DA3BF',
    tickerBg: '#050D1A',
    patternStroke: 'rgba(224, 192, 128, 0.055)',
    previewSwatches: ['#071224', '#112A4E', '#E0C080'],
  },
  'warm-charcoal': {
    id: 'warm-charcoal',
    name: 'Warm Minimal Charcoal',
    description: 'Arang hangat minimalis kontras tinggi dengan aksen perunggu klasik.',
    isLight: false,
    bgGradient: 'linear-gradient(145deg, #12110F 0%, #1C1A17 52%, #24211C 100%)',
    surface: 'rgba(30, 27, 24, 0.76)',
    surfaceStrong: 'rgba(21, 19, 17, 0.90)',
    surfaceBorder: 'rgba(209, 169, 108, 0.22)',
    accent: '#D1A96C',
    accentBright: '#ECCB92',
    accentSoft: 'rgba(209, 169, 108, 0.15)',
    accentText: '#141210',
    clockColor: '#FAF8F5',
    countdownCardBg: 'linear-gradient(160deg, #171512 0%, #26221C 100%)',
    textPrimary: '#FAF8F5',
    textSecondary: '#DED8CE',
    textMuted: '#A1998C',
    tickerBg: '#0D0C0A',
    patternStroke: 'rgba(209, 169, 108, 0.055)',
    previewSwatches: ['#12110F', '#24211C', '#D1A96C'],
  },
};

export const THEME_LIST: TVThemePalette[] = Object.values(TV_THEMES);
