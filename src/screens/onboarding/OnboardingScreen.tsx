import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { AppText, BookCover, Button } from "../../components";
import { EASE_OUT, useTheme } from "../../theme";
import { t } from "../../i18n";
import { trackEvent } from "../../services/analyticsEvents";

type Props = {
  onComplete: () => void | Promise<void>;
  onSkip: () => void | Promise<void>;
};

/** Three generated cloth covers, fanned like books set down on a table. */
const FAN = [
  { title: "Middlemarch", author: "George Eliot", rotate: "-9deg", x: -70, y: 14 },
  { title: "The Odyssey", author: "Homer", rotate: "7deg", x: 70, y: 18 },
  { title: "Persuasion", author: "Jane Austen", rotate: "-1deg", x: 0, y: 0 },
] as const;

// Shown once per install — the one place where a slower, staged entrance is earned.
const coverEnter = (i: number) =>
  FadeInDown.delay(120 + i * 90).duration(520).easing(EASE_OUT);
const TEXT_ENTER = FadeInDown.delay(420).duration(420).easing(EASE_OUT);
const ACTIONS_ENTER = FadeInDown.delay(560).duration(360).easing(EASE_OUT);

const POINTS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: "library-outline", text: "Track physical books, ebooks and audiobooks" },
  { icon: "leaf-outline", text: "Keep notes, goals and insights offline" },
  { icon: "share-outline", text: "Export your library whenever you like" },
];

export function OnboardingScreen({ onComplete, onSkip }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const copy = t();
  const motion = !reduceMotion;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.paper,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
          paddingHorizontal: spacing.lg,
        },
      ]}
    >
      <View style={styles.fan} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[styles.table, { backgroundColor: colors.paperSunken, borderRadius: radii.xl }]} />
        {FAN.map((book, i) => (
          <Animated.View
            key={book.title}
            entering={motion ? coverEnter(i) : undefined}
            style={[styles.fanItem, { transform: [{ translateX: book.x }, { translateY: book.y }] }]}
          >
            <View style={{ transform: [{ rotate: book.rotate }] }}>
              <BookCover title={book.title} author={book.author} size="lg" elevated />
            </View>
          </Animated.View>
        ))}
      </View>

      <Animated.View entering={motion ? TEXT_ENTER : undefined} style={{ flex: 1, gap: spacing.md, justifyContent: "center" }}>
        <AppText variant="eyebrow" tone="accent">
          {copy.appName}
        </AppText>
        <AppText variant="hero" accessibilityRole="header">
          {copy.onboarding.title}
        </AppText>
        <AppText variant="callout" tone="muted">
          {copy.onboarding.body}
        </AppText>
        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          {POINTS.map((p) => (
            <View key={p.text} style={styles.point}>
              <View style={[styles.pointIcon, { backgroundColor: colors.accentSoft, borderRadius: radii.sm }]}>
                <Ionicons name={p.icon} size={16} color={colors.accent} />
              </View>
              <AppText variant="body" style={{ flex: 1 }}>
                {p.text}
              </AppText>
            </View>
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={motion ? ACTIONS_ENTER : undefined} style={{ gap: spacing.xs }}>
        <Button
          label={copy.onboarding.cta}
          size="lg"
          icon="add"
          onPress={() => {
            void trackEvent("onboarding_completed");
            void onComplete();
          }}
        />
        <Button
          label={copy.onboarding.skip}
          variant="ghost"
          onPress={() => {
            void trackEvent("onboarding_skipped");
            void onSkip();
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fan: { height: 230, alignItems: "center", justifyContent: "center" },
  table: { position: "absolute", left: 8, right: 8, bottom: 0, height: 120 },
  fanItem: { position: "absolute" },
  point: { flexDirection: "row", alignItems: "center", gap: 12 },
  pointIcon: { width: 30, height: 30, alignItems: "center", justifyContent: "center" },
});
