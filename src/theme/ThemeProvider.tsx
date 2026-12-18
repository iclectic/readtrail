import React, { createContext, useContext, useMemo } from "react";
import { Platform, useColorScheme } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import type { AppSettings } from "../domain/types";
import {
  buildTypography,
  colorsForScheme,
  coverBindings,
  coverFoil,
  darkPalette,
  elevationFor,
  fontFamilies,
  motionTokens,
  palette,
  radii,
  spacing,
  typography,
  touchTarget,
  type ElevationLevel,
  type ThemeColors,
  type Typography,
} from "./tokens";

/** Soft upper bound for system Dynamic Type scaling on product UI. */
export const MAX_FONT_SIZE_MULTIPLIER = 1.6;

/** Platform serif used until (or if) the bundled display face fails to load. */
export const FALLBACK_SERIF = Platform.select({ ios: "Georgia", default: "serif" });

type ThemeContextValue = {
  scheme: "light" | "dark";
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: Typography;
  touchTarget: number;
  /** True when the in-app setting OR the OS accessibility setting asks for it. */
  reduceMotion: boolean;
  maxFontSizeMultiplier: number;
  elevation: (level: ElevationLevel) => ReturnType<typeof elevationFor>;
  motion: typeof motionTokens;
};

const ThemeContext = createContext<ThemeContextValue>({
  scheme: "light",
  colors: palette,
  spacing,
  radii,
  typography,
  touchTarget,
  reduceMotion: false,
  maxFontSizeMultiplier: MAX_FONT_SIZE_MULTIPLIER,
  elevation: (level) => elevationFor("light", level),
  motion: motionTokens,
});

export function ThemeProvider({
  children,
  preference = "system",
  reduceMotion = false,
  fontsLoaded = true,
}: {
  children: React.ReactNode;
  preference?: AppSettings["theme"];
  reduceMotion?: boolean;
  fontsLoaded?: boolean;
}) {
  const system = useColorScheme();
  const systemReduceMotion = useReducedMotion();
  const scheme: "light" | "dark" =
    preference === "system" ? (system === "dark" ? "dark" : "light") : preference;
  const effectiveReduceMotion = reduceMotion || systemReduceMotion;

  const value = useMemo<ThemeContextValue>(() => {
    const type = fontsLoaded
      ? typography
      : buildTypography(FALLBACK_SERIF, FALLBACK_SERIF);
    return {
      scheme,
      colors: colorsForScheme(scheme),
      spacing,
      radii,
      typography: type,
      touchTarget,
      reduceMotion: effectiveReduceMotion,
      maxFontSizeMultiplier: MAX_FONT_SIZE_MULTIPLIER,
      elevation: (level) => elevationFor(scheme, level),
      motion: motionTokens,
    };
  }, [scheme, effectiveReduceMotion, fontsLoaded]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export {
  palette,
  darkPalette,
  spacing,
  radii,
  typography,
  touchTarget,
  coverBindings,
  coverFoil,
  fontFamilies,
};
