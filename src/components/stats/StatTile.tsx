import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { AppText } from "../ui/AppText";

type Props = {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: "paper" | "night";
};

/**
 * A figure and its caption. The figure is set in the serif with tabular
 * numerals; numbers don't count up — figures people read shouldn't move.
 */
export function StatTile({ label, value, icon, tone = "paper" }: Props) {
  const { colors } = useTheme();
  const night = tone === "night";
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.labelRow}>
        {icon ? (
          <Ionicons name={icon} size={13} color={night ? colors.nightMuted : colors.inkSubtle} />
        ) : null}
        <AppText variant="caption" tone={night ? "nightMuted" : "muted"} numberOfLines={1}>
          {label}
        </AppText>
      </View>
      <AppText variant="numeral" tone={night ? "night" : "ink"} tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flexBasis: "45%", flexGrow: 1, paddingVertical: 10, paddingRight: 8, gap: 2 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 5 },
});
