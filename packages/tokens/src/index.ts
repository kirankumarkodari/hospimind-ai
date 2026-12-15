/**
 * Hospimind design tokens. Plain values only: each app maps them into its own
 * styling system (Tailwind on web, NativeWind / StyleSheet on mobile).
 * Change brand colours here and both apps follow.
 */
export const brand = {
  name: 'Hospimind',
  suffix: 'AI',
  tagline: 'Hospital command center',
} as const;

export const colors = {
  bg: {
    base: '#06171A',
    raised: '#0B2226',
    sidebar: '#071B1E',
    card: '#10272B',
    cardHover: '#143036',
    inset: '#0A1D20',
  },
  border: {
    subtle: 'rgba(255,255,255,0.07)',
    strong: 'rgba(255,255,255,0.14)',
    ai: 'rgba(247,145,61,0.45)',
  },
  text: {
    primary: '#F1F5F4',
    secondary: '#A3B6B4',
    muted: '#6F8886',
    inverse: '#05221F',
  },
  teal: { 300: '#5EEAD4', 400: '#2DD4BF', 500: '#14B8A6', 600: '#0D9488', 900: '#0F3B38' },
  orange: { 300: '#FDBA74', 400: '#FB9A4B', 500: '#F97316', 900: '#3A2414' },
  yellow: { 400: '#F5C84B', 900: '#3A3418' },
  blue: { 300: '#9DB8E8', 400: '#6E93D6', 900: '#1B2E4D' },
  red: { 400: '#F87171' },
  status: {
    occupied: { bg: '#0F3B38', border: '#1E5A55', text: '#CFE9E5' },
    critical: { bg: '#F97316', border: '#FB9A4B', text: '#FFFFFF' },
    dischargeDue: { bg: '#1B2E4D', border: '#3E5F96', text: '#D5E2F7' },
    cleaning: { bg: '#3A3418', border: '#8B7A33', text: '#F5C84B' },
    free: { bg: 'transparent', border: 'rgba(255,255,255,0.28)', text: '#A3B6B4' },
    reserved: { bg: '#0A1D20', border: '#2DD4BF', text: '#5EEAD4' },
  },
  tone: {
    good: '#2DD4BF',
    warning: '#FB9A4B',
    caution: '#F5C84B',
    info: '#6E93D6',
  },
} as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40 } as const;

export const typography = {
  fontFamily: {
    sans: "'Inter', 'Noto Sans Telugu', system-ui, -apple-system, 'Segoe UI', sans-serif",
    display: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
  },
  size: { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, '2xl': 28, '3xl': 36, '4xl': 44 },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
  eyebrowTracking: 0.14,
} as const;

export const chart = {
  series: ['#2DD4BF', '#FB9A4B', '#6E93D6', '#F5C84B'],
  grid: 'rgba(255,255,255,0.06)',
  axis: '#6F8886',
  band: 'rgba(45,212,191,0.16)',
} as const;

export type Tone = 'default' | 'good' | 'warning' | 'caution' | 'info';
export type BedStatus = keyof typeof colors.status;
