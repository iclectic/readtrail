import React from "react";
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { CSS_EASE_OUT, DURATION, useTheme } from "../../theme";
import { ensureMinTouchSize } from "../../utils/accessibility";
import { AppText } from "./AppText";
import { Touchable, type TouchableProps } from "./Touchable";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet" | "night";
type Size = "sm" | "md" | "lg";

type Props = Omit<TouchableProps, "children"> & {
  label: string;
  variant?: ButtonVariant;
  size?: Size;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
  /** Stretch to the parent's width. Default true for md/lg. */
  block?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Buttons keep their label in the layout while loading (only its opacity
 * changes), so the spinner never changes the button's width — no layout shift.
 */
export function Button({
  label,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  trailingIcon,
  block,
  disabled,
  style,
  accessibilityLabel,
  ...rest
}: Props) {
  const { colors, radii, touchTarget } = useTheme();
  const isDisabled = Boolean(disabled) || loading;

  const palette: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: colors.accent, fg: colors.accentInk, border: colors.accent },
    secondary: { bg: colors.paperElevated, fg: colors.ink, border: colors.lineStrong },
    ghost: { bg: "transparent", fg: colors.ink, border: "transparent" },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
    quiet: { bg: "transparent", fg: colors.accent, border: "transparent" },
    night: { bg: colors.nightGilt, fg: colors.night, border: colors.nightGilt },
  };
  const { bg, fg, border } = palette[variant];
  const heights = { sm: 36, md: ensureMinTouchSize(touchTarget) + 4, lg: 56 };
  const isBlock = block ?? (size !== "sm" && variant !== "quiet");
  const textVariant = size === "sm" ? "label" : "bodyStrong";

  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={size === "sm" ? 6 : 4}
      style={[
        styles.base,
        {
          minHeight: heights[size],
          paddingHorizontal: size === "sm" ? 14 : 20,
          backgroundColor: bg,
          borderColor: border,
          borderRadius: size === "lg" ? radii.lg : radii.md,
          alignSelf: isBlock ? "stretch" : "flex-start",
        },
        variant === "quiet" ? styles.quiet : null,
        style,
      ]}
      {...rest}
    >
      <Animated.View
        style={[
          styles.content,
          {
            opacity: loading ? 0 : 1,
            transitionProperty: "opacity",
            transitionDuration: DURATION.quick,
            transitionTimingFunction: CSS_EASE_OUT,
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={size === "sm" ? 16 : 19} color={fg} /> : null}
        <AppText variant={textVariant} style={{ color: fg }} numberOfLines={1}>
          {label}
        </AppText>
        {trailingIcon ? (
          <Ionicons name={trailingIcon} size={size === "sm" ? 15 : 17} color={fg} />
        ) : null}
      </Animated.View>
      {loading ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.spinner}>
            <ActivityIndicator color={fg} />
          </View>
        </View>
      ) : null}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  quiet: { paddingHorizontal: 4, minHeight: 36 },
  content: { flexDirection: "row", alignItems: "center", gap: 8 },
  spinner: { flex: 1, alignItems: "center", justifyContent: "center" },
});
