import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { selectionHaptic } from "../../utils/haptics";
import { AppText } from "./AppText";
import { IconButton } from "./IconButton";

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
};

/**
 * Numeric stepper: a big serif figure between − and +. Adjustable for screen
 * readers (swipe up/down), and each step is a selection haptic.
 */
export function Stepper({ label, value, onChange, min = 0, max = 9999, step = 1, suffix }: Props) {
  const { colors, radii } = useTheme();
  const set = (next: number) => {
    const clamped = Math.max(min, Math.min(max, next));
    if (clamped !== value) {
      selectionHaptic();
      onChange(clamped);
    }
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: `${value}${suffix ? ` ${suffix}` : ""}` }}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === "increment") set(value + step);
        if (e.nativeEvent.actionName === "decrement") set(value - step);
      }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      style={[styles.row, { backgroundColor: colors.paperSunken, borderRadius: radii.lg }]}
    >
      <IconButton
        icon="remove"
        label={`Decrease ${label}`}
        variant="outline"
        size={40}
        disabled={value <= min}
        onPress={() => set(value - step)}
      />
      <View style={styles.value}>
        <AppText variant="numeral" tabular align="center">
          {value}
        </AppText>
        {suffix ? (
          <AppText variant="caption" tone="muted" align="center">
            {suffix}
          </AppText>
        ) : null}
      </View>
      <IconButton
        icon="add"
        label={`Increase ${label}`}
        variant="outline"
        size={40}
        disabled={value >= max}
        onPress={() => set(value + step)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", padding: 8, gap: 8 },
  value: { flex: 1, alignItems: "center" },
});
