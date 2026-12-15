import React from "react";
import { Text, type TextProps } from "react-native";
import { useTheme, type TypographyVariant } from "../../theme";

export type TextTone =
  | "ink"
  | "muted"
  | "subtle"
  | "accent"
  | "gilt"
  | "danger"
  | "success"
  | "warning"
  | "onAccent"
  | "night"
  | "nightMuted"
  | "nightGilt";

type Props = TextProps & {
  variant?: TypographyVariant;
  tone?: TextTone;
  align?: "left" | "center" | "right";
  /** Tabular figures so counters and timers don't jitter as digits change. */
  tabular?: boolean;
};

/**
 * Text that speaks the design system: a type variant, a colour tone and the
 * theme's Dynamic Type cap. Every screen renders copy through this.
 */
export function AppText({
  variant = "body",
  tone = "ink",
  align,
  tabular,
  maxFontSizeMultiplier,
  style,
  ...rest
}: Props) {
  const { colors, typography, maxFontSizeMultiplier: themeMax } = useTheme();
  const color = {
    ink: colors.ink,
    muted: colors.inkMuted,
    subtle: colors.inkSubtle,
    accent: colors.accent,
    gilt: colors.gilt,
    danger: colors.danger,
    success: colors.success,
    warning: colors.warning,
    onAccent: colors.accentInk,
    night: colors.nightInk,
    nightMuted: colors.nightMuted,
    nightGilt: colors.nightGilt,
  }[tone];

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? themeMax}
      style={[
        typography[variant],
        { color },
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ["tabular-nums"] } : null,
        style,
      ]}
      {...rest}
    />
  );
}
