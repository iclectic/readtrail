import React from "react";
import { View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { useTheme, type ElevationLevel } from "../../theme";

type Tone = "raised" | "sunken" | "night" | "outline" | "accent" | "gilt";

type Props = ViewProps & {
  tone?: Tone;
  elevation?: ElevationLevel;
  padding?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A layered surface. Raised surfaces sit on the parchment with a soft shadow
 * and hairline edge instead of a heavy border; "night" is the deep forest
 * surface reserved for signature moments (streaks, reports, celebrations).
 */
export function Surface({
  tone = "raised",
  elevation,
  padding,
  radius,
  style,
  children,
  ...rest
}: Props) {
  const { colors, radii, spacing, elevation: elevate } = useTheme();
  const look: Record<Tone, ViewStyle> = {
    raised: { backgroundColor: colors.paperElevated, borderColor: colors.line },
    sunken: { backgroundColor: colors.paperSunken, borderColor: "transparent" },
    night: { backgroundColor: colors.night, borderColor: colors.nightLine },
    outline: { backgroundColor: "transparent", borderColor: colors.lineStrong },
    accent: { backgroundColor: colors.accentSoft, borderColor: "transparent" },
    gilt: { backgroundColor: colors.giltSoft, borderColor: "transparent" },
  };
  const level = elevation ?? (tone === "raised" ? 1 : tone === "night" ? 2 : 0);

  return (
    <View
      style={[
        {
          borderRadius: radius ?? radii.lg,
          padding: padding ?? spacing.md,
          borderWidth: 0.5,
        },
        look[tone],
        elevate(level),
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}
