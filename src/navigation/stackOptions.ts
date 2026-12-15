import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import type { ThemeColors, Typography } from "../theme";

/**
 * Shared native-stack options. Screen transitions stay native (the platform
 * push keeps the interactive back gesture and matches the OS); under reduced
 * motion every push becomes a crossfade.
 */
export function stackScreenOptions(
  colors: ThemeColors,
  typography: Typography,
  reduceMotion: boolean
): NativeStackNavigationOptions {
  return {
    headerStyle: { backgroundColor: colors.paper },
    headerShadowVisible: false,
    headerTintColor: colors.ink,
    headerTitleStyle: {
      color: colors.ink,
      fontFamily: typography.headline.fontFamily,
      fontSize: 21,
      fontWeight: "400",
    },
    headerBackButtonDisplayMode: "minimal",
    contentStyle: { backgroundColor: colors.paper },
    animation: reduceMotion ? "fade" : "default",
  };
}
