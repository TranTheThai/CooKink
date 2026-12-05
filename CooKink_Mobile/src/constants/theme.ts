export const COLORS = {
  bg1: '#F7F3FF',
  bg2: '#FAF8FF',
  bg3: '#EEF8FF',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceSoft: 'rgba(255, 255, 255, 0.88)',
  soft: '#F2EBFF',
  softBlue: '#EEF9FF',
  ink: '#1F2937',
  text: '#1F2937',
  muted: '#6B7280',
  subtle: '#94A3B8',
  primary: '#7C5CFF',
  primary2: '#A855F7',
  primaryDark: '#6B4CFF',
  secondary: '#22D3EE',
  secondarySoft: '#ECFEFF',
  line: 'rgba(124, 92, 255, 0.12)',
  lineStrong: 'rgba(124, 92, 255, 0.22)',
  chip: '#FFFFFF',
  chipActive: '#7C5CFF',
  success: '#2BC48A',
  danger: '#FB7185',
  warning: '#F59E0B',
  white: '#FFFFFF',
  overlay: 'rgba(76, 45, 163, 0.18)',
} as const;

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_COLORS = {
  light: COLORS,
  dark: {
    bg1: '#181227',
    bg2: '#21163A',
    bg3: '#151A32',
    surface: '#211A37',
    surfaceElevated: '#2A2144',
    surfaceSoft: 'rgba(42, 33, 68, 0.82)',
    soft: '#36285A',
    softBlue: '#1F304A',
    ink: '#F8F5FF',
    text: '#F8F5FF',
    muted: '#B8B1CC',
    subtle: '#8A84A4',
    primary: '#9B85FF',
    primary2: '#C084FC',
    primaryDark: '#D8CCFF',
    secondary: '#67E8F9',
    secondarySoft: '#163648',
    line: 'rgba(216, 204, 255, 0.12)',
    lineStrong: 'rgba(216, 204, 255, 0.22)',
    chip: '#2A2144',
    chipActive: '#9B85FF',
    success: '#34D399',
    danger: '#FDA4AF',
    warning: '#FBBF24',
    white: '#FFFFFF',
    overlay: 'rgba(10, 8, 22, 0.58)',
  },
} as const;

export const FONTS = {
  heading: 'Sora_700Bold',
  title: 'Sora_600SemiBold',
  body: 'Manrope_400Regular',
  bodyBold: 'Manrope_600SemiBold',
} as const;

export const FONT_SIZE = {
  xs: 16,
  sm: 18,
  md: 20,
  lg: 22,
  xl: 26,
  '2xl': 30,
  '3xl': 36,
} as const;

export const LINE_HEIGHT = {
  xs: 20,
  sm: 24,
  md: 28,
  lg: 32,
  xl: 36,
} as const;

export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 12,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const LAYOUT = {
  screenPadding: 16,
  bottomTabOffset: 118,
  recipeImageRatio: 4 / 3,
} as const;

export const SHADOW = {
  shadowColor: '#7C5CFF',
  shadowOffset: { width: 0, height: 14 },
  shadowOpacity: 0.12,
  shadowRadius: 28,
  elevation: 10,
} as const;

export const SHADOWS = {
  soft: {
    shadowColor: '#7C5CFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  card: SHADOW,
} as const;
