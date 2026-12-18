/**
 * ReadTrail design tokens — "Paper & Ink".
 *
 * A warm parchment ground, ink-black type, a single forest-green accent and a
 * gilt highlight reserved for milestones. Deep "night" surfaces carry the
 * signature moments (streak card, annual report, celebrations).
 *
 * Every text/background pair used for body copy is checked against WCAG AA
 * (4.5:1) in `__tests__/utils/accessibility.test.ts`.
 *
 * This module must stay free of native imports so it can run under Jest.
 */

export const palette = {
  ink: "#1B1814",
  inkMuted: "#57504A",
  inkSubtle: "#6B6359",
  paper: "#F5F0E6",
  paperElevated: "#FFFCF5",
  paperSunken: "#ECE5D6",
  line: "#E2D9C8",
  lineStrong: "#CDC2AE",
  accent: "#0E5A4A",
  accentPressed: "#0A473A",
  accentSoft: "#DCEAE2",
  accentInk: "#FFFFFF",
  gilt: "#8F5410",
  giltSoft: "#F3E3C7",
  danger: "#9B1C1C",
  dangerSoft: "#F7E3DF",
  warning: "#8A4B0C",
  success: "#1C6B3A",
  successSoft: "#DCEEDF",
  overlay: "rgba(27, 24, 20, 0.42)",
  shadow: "#2A2117",
  night: "#10302A",
  nightRaised: "#173C34",
  nightInk: "#F4EEDF",
  nightMuted: "#A9C2B8",
  nightLine: "#24493F",
  nightGilt: "#E6B65C",
  heat: ["#E6DECF", "#C9DFD3", "#8EBDA8", "#357A63", "#0E5A4A"],
  chart: ["#0E5A4A", "#B45309", "#1D4ED8", "#9F1239", "#6D28D9", "#0E7490"],
} as const;

export const darkPalette = {
  ink: "#F2ECE1",
  inkMuted: "#CBC3B6",
  inkSubtle: "#A39A8D",
  paper: "#121110",
  paperElevated: "#1C1A17",
  paperSunken: "#0C0B0A",
  line: "#2E2A25",
  lineStrong: "#433C34",
  accent: "#5BB89B",
  accentPressed: "#4AA588",
  accentSoft: "#17312A",
  accentInk: "#08201A",
  gilt: "#E2B562",
  giltSoft: "#3A2C14",
  danger: "#F4A3A3",
  dangerSoft: "#3A1B1B",
  warning: "#F2C063",
  success: "#8FD9A8",
  successSoft: "#16301F",
  overlay: "rgba(0, 0, 0, 0.6)",
  shadow: "#000000",
  night: "#0E2722",
  nightRaised: "#15352E",
  nightInk: "#F4EEDF",
  nightMuted: "#A9C2B8",
  nightLine: "#24493F",
  nightGilt: "#E6B65C",
  heat: ["#26231F", "#1E4A3E", "#2C6E5A", "#3F9A7D", "#6FD0AE"],
  chart: ["#5BB89B", "#F59E0B", "#60A5FA", "#FB7185", "#C4B5FD", "#22D3EE"],
} as const;

/**
 * Cloth-binding colours for generated covers. Each pairs with `coverFoil`
 * at ≥ 4.5:1, so the title stamped on the cover stays legible.
 */
export const coverBindings = [
  "#1F4D43",
  "#7A2E2A",
  "#22344F",
  "#8C5A1F",
  "#4B2E4F",
  "#3D4A52",
  "#5E4A34",
  "#2F5D62",
] as const;
export const coverFoil = "#F3EAD7";

export const spacing = {
  xxxs: 2,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

/** Font family names registered by `expo-font` at boot. */
export const fontFamilies = {
  serif: "InstrumentSerif_400Regular",
  serifItalic: "InstrumentSerif_400Regular_Italic",
} as const;

type Weight = "400" | "500" | "600" | "700";

export type TypeToken = {
  fontSize: number;
  lineHeight: number;
  fontWeight: Weight;
  letterSpacing?: number;
  fontFamily?: string;
  fontStyle?: "normal" | "italic";
  textTransform?: "uppercase" | "none";
};

/**
 * Type scale. Serif tokens (hero, display, headline, numeral, quote) are the
 * editorial voice: titles, big figures and quotations. Everything functional
 * stays in the platform sans for legibility and Dynamic Type behaviour.
 *
 * Tracking is size-specific: negative on large serif, positive on eyebrows.
 */
export function buildTypography(serif: string | undefined, serifItalic: string | undefined) {
  const serifFace = (size: number, line: number, tracking: number): TypeToken => ({
    fontSize: size,
    lineHeight: line,
    fontWeight: "400",
    letterSpacing: tracking,
    fontFamily: serif,
  });
  return {
    hero: serifFace(48, 52, -0.8),
    display: serifFace(38, 42, -0.6),
    headline: serifFace(28, 32, -0.3),
    numeral: serifFace(34, 38, -0.4),
    quote: {
      fontSize: 21,
      lineHeight: 29,
      fontWeight: "400",
      letterSpacing: -0.1,
      fontFamily: serifItalic,
      fontStyle: serifItalic ? "normal" : "italic",
    } as TypeToken,
    title: { fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.3 } as TypeToken,
    subtitle: { fontSize: 17, lineHeight: 22, fontWeight: "600", letterSpacing: -0.2 } as TypeToken,
    body: { fontSize: 16, lineHeight: 23, fontWeight: "400" } as TypeToken,
    bodyStrong: { fontSize: 16, lineHeight: 23, fontWeight: "600", letterSpacing: -0.1 } as TypeToken,
    callout: { fontSize: 15, lineHeight: 21, fontWeight: "400" } as TypeToken,
    caption: { fontSize: 13, lineHeight: 18, fontWeight: "500" } as TypeToken,
    label: { fontSize: 14, lineHeight: 18, fontWeight: "600" } as TypeToken,
    eyebrow: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      letterSpacing: 1.4,
      textTransform: "uppercase",
    } as TypeToken,
  };
}

export const typography = buildTypography(fontFamilies.serif, fontFamilies.serifItalic);
export type Typography = typeof typography;
export type TypographyVariant = keyof Typography;

export const touchTarget = 44;

/**
 * Motion tokens. Plain numbers so they are testable without native modules;
 * `motion.ts` turns them into Reanimated easings and springs.
 *
 * Values follow Emil Kowalski's animate-expo tables: UI motion stays under
 * 300ms, press feedback 100–150ms, and springs use the duration +
 * dampingRatio form (no bounce unless a gesture carried momentum).
 */
export const motionTokens = {
  duration: {
    press: 120,
    quick: 180,
    base: 240,
    slow: 300,
    progress: 520,
    celebrate: 900,
  },
  bezier: {
    /** Strong ease-out: entering, exiting, default. */
    out: [0.23, 1, 0.32, 1] as const,
    /** Strong ease-in-out: on-screen movement and morphs. */
    inOut: [0.77, 0, 0.175, 1] as const,
    /** iOS sheet curve. */
    sheet: [0.32, 0.72, 0, 1] as const,
  },
  spring: {
    settle: { duration: 400, dampingRatio: 1 },
    snap: { duration: 400, dampingRatio: 0.8 },
    sheet: { duration: 300, dampingRatio: 0.8 },
    /** Only for celebrations (rare tier, delight budget). */
    delight: { duration: 500, dampingRatio: 0.62 },
  },
  pressScale: 0.97,
  /** Stagger between items in a group entrance (30–80ms, non-uniform). */
  stagger: 40,
} as const;

export type ThemeColors = {
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  paper: string;
  paperElevated: string;
  paperSunken: string;
  line: string;
  lineStrong: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  accentInk: string;
  gilt: string;
  giltSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  success: string;
  successSoft: string;
  overlay: string;
  shadow: string;
  night: string;
  nightRaised: string;
  nightInk: string;
  nightMuted: string;
  nightLine: string;
  nightGilt: string;
  heat: readonly string[];
  chart: readonly string[];
};

export function colorsForScheme(scheme: "light" | "dark"): ThemeColors {
  return scheme === "dark" ? darkPalette : palette;
}

export type ElevationLevel = 0 | 1 | 2 | 3;

/**
 * Elevation as static shadow layers (never animated: animating Android
 * `elevation` re-renders the shadow every frame). Dark mode leans on surface
 * lightness instead of shadow, which reads poorly on near-black.
 */
export function elevationFor(scheme: "light" | "dark", level: ElevationLevel) {
  if (level === 0) return {};
  const dark = scheme === "dark";
  const table = {
    1: { radius: 6, y: 2, opacity: dark ? 0.35 : 0.06, elevation: 1 },
    2: { radius: 16, y: 6, opacity: dark ? 0.45 : 0.1, elevation: 4 },
    3: { radius: 28, y: 14, opacity: dark ? 0.55 : 0.16, elevation: 10 },
  }[level];
  return {
    shadowColor: dark ? "#000000" : palette.shadow,
    shadowOpacity: table.opacity,
    shadowRadius: table.radius,
    shadowOffset: { width: 0, height: table.y },
    elevation: table.elevation,
  };
}
