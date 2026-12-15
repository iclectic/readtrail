import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme";
import { AppText } from "./AppText";

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Trailing controls (icon buttons) aligned with the eyebrow row. */
  actions?: React.ReactNode;
  /** Add the top safe-area inset — for screens without a native header. */
  inset?: boolean;
  compact?: boolean;
};

/**
 * Editorial masthead: a small uppercase eyebrow, a serif display title and an
 * optional dek. Replaces the native tab header so each tab has exactly one
 * title (the old layout showed both).
 */
export function ScreenHeader({ eyebrow, title, subtitle, actions, inset, compact }: Props) {
  const insets = useSafeAreaInsets();
  const { spacing } = useTheme();

  return (
    <View
      style={{
        paddingTop: (inset ? insets.top : 0) + (compact ? spacing.xs : spacing.md),
        paddingBottom: compact ? spacing.sm : spacing.md,
        gap: spacing.xxs,
      }}
    >
      <View style={styles.topRow}>
        <AppText variant="eyebrow" tone="accent" style={{ flex: 1 }} numberOfLines={1}>
          {eyebrow ?? " "}
        </AppText>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
      <AppText variant={compact ? "headline" : "display"} accessibilityRole="header">
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="callout" tone="muted" style={{ marginTop: spacing.xxs }}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", alignItems: "center", minHeight: 36, gap: 8 },
  actions: { flexDirection: "row", alignItems: "center", gap: 6 },
});
