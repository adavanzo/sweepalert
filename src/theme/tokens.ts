/**
 * Design tokens for the violet "know the day, know the side" look: violet for
 * actions, curb yellow for a sweep that is coming up, lilac for "you're fine",
 * and red only when the car has to move now.
 */

export type ThemeName = 'light' | 'dark';

export interface Palette {
  bg: string;
  card: string;
  card2: string;
  ink: string;
  dim: string;
  line: string;
  chrome: string;
  accent: string;
  accentT: string;
  /** Text and icons on a solid accent (or `bad`) fill. */
  onAccent: string;
  ok: string;
  okT: string;
  warn: string;
  warnT: string;
  bad: string;
  badT: string;
  /** Solid status fills: painted curbs, calendar days, dots. */
  curbOk: string;
  curbWarn: string;
  curbBad: string;
  /** Text on `curbWarn` / `curbOk` fills. */
  onCurb: string;
  /** The street seen from above. */
  sidewalk: string;
  road: string;
  lane: string;
  curb: string;
  otherCar: string;
  otherGlass: string;
}

export const LIGHT: Palette = {
  bg: '#f7f6fb',
  card: '#ffffff',
  card2: '#f1effa',
  ink: '#1a1630',
  dim: '#55516a',
  line: 'rgba(26,22,48,0.11)',
  chrome: '#e4e2ee',
  accent: '#5a3fe0',
  accentT: '#eeebfd',
  onAccent: '#ffffff',
  ok: '#4a32c4',
  okT: '#e4dffc',
  warn: '#6e4700',
  warnT: '#fff0cf',
  bad: '#a32817',
  badT: '#fbe4df',
  curbOk: '#b1a3f5',
  curbWarn: '#ffc65c',
  curbBad: '#e2553f',
  onCurb: '#1a1630',
  sidewalk: '#e4e5ec',
  road: '#fafafc',
  lane: '#cfd2dc',
  curb: '#c9ccd6',
  otherCar: '#cdd0d8',
  otherGlass: '#969ba8',
};

export const DARK: Palette = {
  bg: '#110f1b',
  card: '#1c1929',
  card2: '#272338',
  ink: '#f3f1fa',
  dim: '#aba6c0',
  line: 'rgba(255,255,255,0.12)',
  chrome: '#000000',
  accent: '#a594ff',
  accentT: '#2e2653',
  onAccent: '#17122e',
  ok: '#c3b8ff',
  okT: '#2e2653',
  warn: '#ffd07a',
  warnT: '#3d2f12',
  bad: '#ff9a88',
  badT: '#47211b',
  curbOk: '#8b7be0',
  curbWarn: '#f2b647',
  curbBad: '#f0705a',
  onCurb: '#17122e',
  sidewalk: '#2a2738',
  road: '#1f1c2b',
  lane: '#45415a',
  curb: '#4b4760',
  otherCar: '#4d495f',
  otherGlass: '#2c293a',
};

export const PALETTES: Record<ThemeName, Palette> = {
  light: LIGHT,
  dark: DARK,
};

/** The five car paint swatches from the design (PAINTS). */
export const CAR_PAINTS = ['#2f6f8f', '#8a5c3b', '#3d6b4a', '#7a3f5f', '#4a4a52'];

/** Onest, one file per weight (React Native can't synthesize them reliably). */
export const FONT = {
  regular: 'Onest_400Regular',
  medium: 'Onest_500Medium',
  semibold: 'Onest_600SemiBold',
  bold: 'Onest_700Bold',
} as const;

/** The Onest family for a `fontWeight` value. */
export function fontFor(weight: string | number | undefined): string {
  if (weight === 'bold') return FONT.bold;
  const w = Number(weight ?? 400);
  if (w >= 700) return FONT.bold;
  if (w >= 600) return FONT.semibold;
  if (w >= 500) return FONT.medium;
  return FONT.regular;
}
