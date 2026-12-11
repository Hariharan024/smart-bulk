/**
 * Smart Bulk — resident app design tokens.
 * Light marketplace styling: white canvas, navy type, marketplace blue actions.
 */

export const Colors = {
  page: '#ffffff',
  canvas: '#f4f7fb',
  surface: '#f8fafc',
  surfaceAlt: '#f1f5f9',
  navBar: '#0b1f3a',
  navy: '#0b1f3a',
  ink: '#0f172a',
  text: '#1e293b',
  muted: '#64748b',
  faint: '#94a3b8',
  line: '#e2e8f0',
  lineStrong: '#cbd5e1',
  blue: '#1a56db',
  blueDark: '#1642b0',
  blueSoft: '#e8f0fe',
  blueTint: '#dbeafe',
  green: '#16a34a',
  greenDark: '#166534',
  greenSoft: '#ecfdf3',
  amber: '#b45309',
  amberSoft: '#fffbeb',
  danger: '#b91c1c',
  dangerSoft: '#fef2f2',
  dangerLine: '#fecaca',
  white: '#ffffff',
  heroBg: '#eaf3fc',
  heroAccent: '#f5f9ff',
} as const;

export const Fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
  seven: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const Layout = {
  formMaxWidth: 460,
  contentMaxWidth: 1320,
  wideBreakpoint: 980,
  tabletBreakpoint: 720,
} as const;
