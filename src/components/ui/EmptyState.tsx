import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { coverBindings, ENTER_RISE, useTheme } from "../../theme";
import { AppText } from "./AppText";
import { Button } from "./Button";

type Props = {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** "shelf" draws three leaning books; an icon name draws a medallion. */
  art?: "shelf" | keyof typeof Ionicons.glyphMap;
  /** Fill the available height and centre (default) or sit inline. */
  inline?: boolean;
};

/**
 * Empty states get the same care as full screens: a small illustration built
 * from the cover system, a serif title, a plain-language next step. One
 * entrance for the whole block (fade + rise) — the parts don't trickle in.
 */
export function EmptyState({ title, body, actionLabel, onAction, art = "shelf", inline }: Props) {
  const { colors, spacing, reduceMotion } = useTheme();

  return (
    <Animated.View
      entering={reduceMotion ? undefined : ENTER_RISE}
      style={[styles.wrap, inline ? styles.inline : styles.fill, { gap: spacing.sm }]}
      accessibilityRole="summary"
    >
      {art === "shelf" ? (
        <View style={styles.shelf} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.book,
                {
                  height: [58, 70, 62][i],
                  backgroundColor: coverBindings[[0, 3, 1][i]!],
                  transform: [{ rotate: i === 2 ? "9deg" : "0deg" }],
                  marginLeft: i === 2 ? 4 : 0,
                },
              ]}
            >
              <View style={styles.bookSpine} />
            </View>
          ))}
          <View style={[styles.plank, { backgroundColor: colors.lineStrong }]} />
        </View>
      ) : (
        <View style={[styles.medallion, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name={art} size={26} color={colors.accent} />
        </View>
      )}
      <AppText variant="headline" align="center">
        {title}
      </AppText>
      {body ? (
        <AppText variant="callout" tone="muted" align="center" style={styles.body}>
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.xs }}>
          <Button label={actionLabel} onPress={onAction} block={false} icon="add" />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingHorizontal: 24 },
  fill: { flex: 1, justifyContent: "center", paddingVertical: 32 },
  inline: { paddingVertical: 28 },
  shelf: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    marginBottom: 12,
    paddingHorizontal: 10,
  },
  book: { width: 22, borderRadius: 2, overflow: "hidden" },
  bookSpine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "22%",
    height: 2,
    backgroundColor: "rgba(243,234,215,0.55)",
  },
  plank: { position: "absolute", left: 0, right: 0, bottom: -3, height: 3, borderRadius: 2 },
  medallion: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  body: { maxWidth: 320 },
});
