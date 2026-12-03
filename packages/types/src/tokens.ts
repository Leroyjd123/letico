/**
 * tokens.ts — Design system token constants
 *
 * All colour, spacing, radius, font, animation, and shadow tokens.
 * buildCssTokenString() produces the CSS custom property declarations
 * to be injected into :root in the root layout.
 *
 * Rule: No hardcoded hex values anywhere in component files.
 * All styling must reference var(--token-name) from this registry.
 */

export const COLOR_TOKENS = {
  // Surface hierarchy — warm paper
  bgPage: '#f6f3ec',
  bgSurface: '#ece7dc',
  bgElevated: '#fffdf8',

  // Primary palette — deep forest green
  primary: '#1f4d36',
  primaryContainer: '#2c6447',
  primaryFixed: '#d6e7d8',
  onPrimary: '#f6f3ec',

  // Text
  textPrimary: '#161a16',
  textSecondary: '#3b423b',
  // ≥ 4.5:1 on every light surface (WCAG AA for body text)
  textMuted: '#5f655d',
  textInverse: '#f6f3ec',

  // Accent — warm marigold, for "today" markers only
  tertiary: '#8a5212', // 5.7:1 on the page — safe for small text
  tertiaryFixed: '#f3e2c4',

  // The day's reading panel: the one committed colour surface
  heroBg: '#1f4d36',
  heroFg: '#f6f3ec',
  heroMuted: 'rgba(246,243,236,0.78)',
  heroTrack: 'rgba(246,243,236,0.22)',

  // Progress bar track — visible on page and surface alike
  track: 'rgba(22,26,22,0.12)',

  // State colours
  stateBorder: 'rgba(31,77,54,0.12)',
  statePartialFill: 'rgba(31,77,54,0.16)',

  // Ghost border (high-density fallback only)
  ghostBorder: 'rgba(190,184,170,0.3)',

  // Analytics
  statCardBg: '#ece7dc',

  // Structural
  outline: 'rgba(22,26,22,0.12)',

  // Semantic states
  success: '#2f6b45',
  error: '#a3242f',
} as const;

export const SPACE_TOKENS = {
  space1: '0.25rem',
  space2: '0.5rem',
  space3: '0.75rem',
  space4: '1rem',
  space5: '1.25rem',
  space6: '1.5rem',
  space8: '2rem',
  space10: '2.5rem',
  space12: '3rem',
  space16: '4rem',
} as const;

export const RADIUS_TOKENS = {
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  full: '9999px',
} as const;

/**
 * Font stacks for environments without next/font (Storybook). In the app,
 * next/font defines --font-headline / --font-body itself (self-hosted files
 * with generated family names), so the root layout must NOT emit these.
 */
export const FONT_TOKENS = {
  headline: 'Manrope, sans-serif',
  body: 'Inter, sans-serif',
} as const;

export const DURATION_TOKENS = {
  fast: '100ms',
  base: '200ms',
  slow: '300ms',
} as const;

export const EASING_TOKENS = {
  standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

export const SHADOW_TOKENS = {
  floating: '0 8px 24px rgba(22,26,22,0.10)',
  continuePill: '0 8px 24px rgba(31,77,54,0.25)',
  card: '0 1px 2px rgba(22,26,22,0.06), 0 4px 12px rgba(22,26,22,0.06)',
} as const;

/**
 * Converts the camelCase token key to a CSS custom property name.
 * e.g. "bgPage" → "--color-bg-page", "space4" → "--space-4"
 */
function toCssVarName(prefix: string, key: string): string {
  const kebab = key.replace(/([A-Z])/g, (match) => `-${match.toLowerCase()}`);
  return `--${prefix}-${kebab}`;
}

/**
 * buildCssTokenString()
 *
 * Returns a string of CSS custom property declarations suitable for injection
 * into a <style> tag on :root in the root layout.
 *
 * Output example:
 *   --color-bg-page: #faf9f6; --color-bg-surface: #f4f3f0; ...
 */
export function buildCssTokenString(options: { includeFonts?: boolean } = {}): string {
  const { includeFonts = false } = options;
  const declarations: string[] = [];

  for (const [key, value] of Object.entries(COLOR_TOKENS)) {
    declarations.push(`${toCssVarName('color', key)}: ${value}`);
  }

  for (const [key, value] of Object.entries(SPACE_TOKENS)) {
    // "space4" → "--space-4" (strip the "space" prefix in the var name)
    const num = key.replace('space', '');
    declarations.push(`--space-${num}: ${value}`);
  }

  for (const [key, value] of Object.entries(RADIUS_TOKENS)) {
    declarations.push(`--radius-${key}: ${value}`);
  }

  // Off by default: a :root declaration here would override the variables
  // next/font sets on <html>, and the real font files would never be used.
  if (includeFonts) {
    for (const [key, value] of Object.entries(FONT_TOKENS)) {
      declarations.push(`--font-${key}: ${value}`);
    }
  }

  for (const [key, value] of Object.entries(DURATION_TOKENS)) {
    declarations.push(`--duration-${key}: ${value}`);
  }

  for (const [key, value] of Object.entries(EASING_TOKENS)) {
    declarations.push(`--easing-${key}: ${value}`);
  }

  for (const [key, value] of Object.entries(SHADOW_TOKENS)) {
    const kebab = key.replace(/([A-Z])/g, (m) => `-${m.toLowerCase()}`);
    declarations.push(`--shadow-${kebab}: ${value}`);
  }

  return declarations.join('; ');
}
