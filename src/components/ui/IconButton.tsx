import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { Touchable, type TouchableProps } from "./Touchable";

type Props = Omit<TouchableProps, "children"> & {
  icon: keyof typeof Ionicons.glyphMap;
  /** Required: icon-only controls need a spoken name. */
  label: string;
  variant?: "plain" | "tinted" | "filled" | "outline" | "night";
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Icon-only control. The visual can be small (36pt) — `hitSlop` brings the
 * touch area up to the 44pt minimum without growing the layout.
 */
export function IconButton({
  icon,
  label,
  variant = "plain",
  size = 36,
  style,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const look = {
    plain: { bg: "transparent", fg: colors.ink, border: "transparent" },
    tinted: { bg: colors.accentSoft, fg: colors.accent, border: "transparent" },
    filled: { bg: colors.accent, fg: colors.accentInk, border: colors.accent },
    outline: { bg: colors.paperElevated, fg: colors.ink, border: colors.line },
    night: { bg: colors.nightRaised, fg: colors.nightInk, border: colors.nightLine },
  }[variant];
  const slop = Math.max(0, Math.ceil((44 - size) / 2));

  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={slop}
      pressedScale={0.94}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: look.bg,
          borderColor: look.border,
        },
        style,
      ]}
      {...rest}
    >
      <Ionicons name={icon} size={Math.round(size * 0.56)} color={look.fg} />
    </Touchable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
