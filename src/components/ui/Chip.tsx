import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { CSS_EASE_OUT, DURATION, useTheme } from "../../theme";
import { AppText } from "./AppText";
import { Touchable } from "./Touchable";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  accessibilityHint?: string;
  accessibilityRole?: "button" | "radio" | "checkbox" | "tab";
  icon?: keyof typeof Ionicons.glyphMap;
  /** Small count shown after the label, e.g. books in a status. */
  count?: number;
  /** "soft" for tags shown as metadata rather than as filters. */
  appearance?: "filter" | "soft";
};

/**
 * Filter / choice chip. Selection is a colour crossfade (180ms, UI thread):
 * a frequent action, so no movement beyond the shared 3% press scale.
 * Visual height is 36pt; hitSlop extends the target to 44pt.
 */
export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityHint,
  accessibilityRole = "button",
  icon,
  count,
  appearance = "filter",
}: Props) {
  const { colors, radii } = useTheme();
  const soft = appearance === "soft";
  const bg = selected
    ? soft
      ? colors.accentSoft
      : colors.ink
    : colors.paperElevated;
  const fg = selected ? (soft ? colors.accent : colors.paper) : colors.ink;
  const border = selected ? (soft ? colors.accentSoft : colors.ink) : colors.line;

  const body = (
    <Animated.View
      style={[
        styles.chip,
        {
          borderRadius: radii.pill,
          backgroundColor: bg,
          borderColor: border,
          transitionProperty: ["backgroundColor", "borderColor"],
          transitionDuration: DURATION.quick,
          transitionTimingFunction: CSS_EASE_OUT,
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={14} color={fg} /> : null}
      <AppText variant="label" style={{ color: fg }} numberOfLines={1}>
        {label}
      </AppText>
      {count != null ? (
        <AppText
          variant="caption"
          tabular
          style={{ color: fg, opacity: 0.7 }}
          accessibilityElementsHidden
        >
          {count}
        </AppText>
      ) : null}
    </Animated.View>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label}>
        {body}
      </View>
    );
  }

  return (
    <Touchable
      accessibilityRole={accessibilityRole}
      accessibilityState={
        accessibilityRole === "checkbox" ? { checked: selected } : { selected }
      }
      accessibilityLabel={count != null ? `${label}, ${count}` : label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      haptic="selection"
      hitSlop={4}
    >
      {body}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
});
