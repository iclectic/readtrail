import { contrastRatio, relativeLuminance } from "../../src/utils/contrast";
import { ensureMinTouchSize } from "../../src/utils/touchTarget";
import {
  coverBindings,
  coverFoil,
  darkPalette,
  palette,
  touchTarget,
} from "../../src/theme/tokens";

describe("accessibility helpers", () => {
  it("enforces minimum touch targets", () => {
    expect(ensureMinTouchSize()).toBe(touchTarget);
    expect(ensureMinTouchSize(32)).toBe(touchTarget);
    expect(ensureMinTouchSize(60)).toBe(60);
  });

  it("computes known WCAG contrast pairs", () => {
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 5);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it("meets WCAG AA for light body text on paper", () => {
    expect(contrastRatio(palette.ink, palette.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.inkMuted, palette.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.accentInk, palette.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("meets WCAG AA for dark body text on paper", () => {
    expect(contrastRatio(darkPalette.ink, darkPalette.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkPalette.inkMuted, darkPalette.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkPalette.accentInk, darkPalette.accent)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("Paper & Ink palette contrast (WCAG 2.2 AA, 4.5:1 for text)", () => {
  const schemes = [
    ["light", palette],
    ["dark", darkPalette],
  ] as const;

  it.each(schemes)("%s: every text tone on every paper surface", (_name, p) => {
    for (const surface of [p.paper, p.paperElevated, p.paperSunken]) {
      for (const text of [p.ink, p.inkMuted, p.inkSubtle, p.accent, p.gilt, p.danger]) {
        expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(schemes)("%s: tinted chips and banners", (_name, p) => {
    expect(contrastRatio(p.accent, p.accentSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.ink, p.accentSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.gilt, p.giltSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.ink, p.giltSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.accentInk, p.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(schemes)("%s: night cards (streak, session, share card)", (_name, p) => {
    for (const surface of [p.night, p.nightRaised]) {
      for (const text of [p.nightInk, p.nightMuted, p.nightGilt]) {
        expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(schemes)("%s: calendar day numbers on heat cells", (name, p) => {
    const deep = name === "dark" ? p.accentInk : "#FFFFFF";
    p.heat.forEach((cell, level) => {
      const text = level >= 3 ? deep : p.ink;
      expect(contrastRatio(text, cell)).toBeGreaterThanOrEqual(4.5);
    });
  });

  it("foil titles read on every generated cloth binding", () => {
    for (const binding of coverBindings) {
      expect(contrastRatio(coverFoil, binding)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
