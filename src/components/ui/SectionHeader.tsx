import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { AppText } from "./AppText";
import { Button } from "./Button";

type Props = {
  title: string;
  eyebrow?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Serif headline for feature sections, sans subtitle for utility ones. */
  serif?: boolean;
};

export function SectionHeader({ title, eyebrow, actionLabel, onAction, serif }: Props) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>
      <View style={{ flex: 1, gap: 2 }}>
        {eyebrow ? (
          <AppText variant="eyebrow" tone="subtle">
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant={serif ? "headline" : "subtitle"} accessibilityRole="header">
          {title}
        </AppText>
      </View>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="quiet" size="sm" onPress={onAction} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
});
