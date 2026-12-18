import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeOutDown, ZoomIn } from "react-native-reanimated";
import { EASE_OUT, useTheme } from "../../theme";
import { errorHaptic, successHaptic } from "../../utils/haptics";
import { AppText } from "../ui/AppText";
import { ProgressRing } from "../ui/ProgressRing";
import type { Milestone } from "../../domain/milestones";

type ToastTone = "success" | "error" | "info";
type Toast = { id: number; message: string; tone: ToastTone };
type Celebration = { id: number; milestone: Milestone; bookTitle: string; detail?: string };

type FeedbackValue = {
  /** Brief, non-blocking confirmation. Replaces success-only Alert dialogs. */
  toast: (message: string, tone?: ToastTone) => void;
  /** Reading milestone card — the rare-tier delight moment. */
  celebrate: (milestone: Milestone, bookTitle: string, detail?: string) => void;
};

const FeedbackContext = createContext<FeedbackValue>({
  toast: () => undefined,
  celebrate: () => undefined,
});

// Module-scope builders (animate-expo: never rebuild in render).
// Toasts rise from the bottom edge and sink back the way they came; the exit
// is ~20% quicker than the entrance.
const TOAST_ENTER = FadeInDown.duration(260).easing(EASE_OUT);
const TOAST_EXIT = FadeOutDown.duration(200).easing(EASE_OUT);
const CARD_ENTER = FadeInDown.duration(380).easing(EASE_OUT);
const CARD_EXIT = FadeOutDown.duration(240).easing(EASE_OUT);
const BADGE_POP = ZoomIn.springify().duration(520).dampingRatio(0.62).delay(420);

const TOAST_MS = 2600;
const CELEBRATION_MS = 4200;

/**
 * Root host for transient feedback. Lives above the navigator so a toast
 * fired just before `navigation.goBack()` survives the screen change.
 * Everything is also announced to screen readers, and haptics fire in the
 * same frame the visual appears — never as the only signal.
 */
export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { colors, radii, spacing, elevation, reduceMotion } = useTheme();
  const [toastState, setToast] = useState<Toast | null>(null);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const seq = useRef(0);

  const toast = useCallback((message: string, tone: ToastTone = "success") => {
    seq.current += 1;
    setToast({ id: seq.current, message, tone });
    if (tone === "success") successHaptic();
    if (tone === "error") errorHaptic();
    AccessibilityInfo.announceForAccessibility(message);
  }, []);

  const celebrate = useCallback((milestone: Milestone, bookTitle: string, detail?: string) => {
    seq.current += 1;
    setToast(null);
    setCelebration({ id: seq.current, milestone, bookTitle, detail });
    successHaptic();
    AccessibilityInfo.announceForAccessibility(`${milestone.title}. ${bookTitle}. ${detail ?? ""}`);
  }, []);

  useEffect(() => {
    if (!toastState) return;
    const t = setTimeout(() => setToast((cur) => (cur?.id === toastState.id ? null : cur)), TOAST_MS);
    return () => clearTimeout(t);
  }, [toastState]);

  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(
      () => setCelebration((cur) => (cur?.id === celebration.id ? null : cur)),
      CELEBRATION_MS
    );
    return () => clearTimeout(t);
  }, [celebration]);

  const value = useMemo(() => ({ toast, celebrate }), [toast, celebrate]);
  // Sit above the tab bar (≈49pt) plus the home indicator.
  const bottom = insets.bottom + 64;

  const toneIcon: Record<ToastTone, keyof typeof Ionicons.glyphMap> = {
    success: "checkmark-circle",
    error: "alert-circle",
    info: "information-circle",
  };
  const toneColor = { success: colors.nightGilt, error: "#F4A3A3", info: colors.nightMuted };

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {toastState ? (
          <Animated.View
            key={toastState.id}
            entering={reduceMotion ? undefined : TOAST_ENTER}
            exiting={reduceMotion ? undefined : TOAST_EXIT}
            style={[styles.toastWrap, { bottom }]}
            pointerEvents="box-none"
          >
            <Pressable
              onPress={() => setToast(null)}
              accessibilityRole="alert"
              accessibilityHint="Double tap to dismiss"
              style={[
                styles.toast,
                { backgroundColor: colors.night, borderRadius: radii.pill },
                elevation(3),
              ]}
            >
              <Ionicons name={toneIcon[toastState.tone]} size={18} color={toneColor[toastState.tone]} />
              <AppText variant="label" tone="night" style={{ flexShrink: 1 }}>
                {toastState.message}
              </AppText>
            </Pressable>
          </Animated.View>
        ) : null}

        {celebration ? (
          <Animated.View
            key={celebration.id}
            entering={reduceMotion ? undefined : CARD_ENTER}
            exiting={reduceMotion ? undefined : CARD_EXIT}
            style={[styles.cardWrap, { bottom, paddingHorizontal: spacing.md }]}
            pointerEvents="box-none"
          >
            <Pressable
              onPress={() => setCelebration(null)}
              accessibilityRole="alert"
              accessibilityLabel={`${celebration.milestone.title}. ${celebration.bookTitle}. ${celebration.detail ?? ""}`}
              accessibilityHint="Double tap to dismiss"
              style={[
                styles.card,
                {
                  backgroundColor: colors.night,
                  borderColor: colors.nightLine,
                  borderRadius: radii.xl,
                  padding: spacing.md,
                  gap: spacing.md,
                },
                elevation(3),
              ]}
            >
              <ProgressRing
                percent={celebration.milestone.percent}
                size={64}
                stroke={6}
                tone="nightGilt"
                delay={120}
              >
                {celebration.milestone.kind === "finished" ? (
                  <Animated.View entering={reduceMotion ? undefined : BADGE_POP}>
                    <Ionicons name="checkmark" size={26} color={colors.nightGilt} />
                  </Animated.View>
                ) : (
                  <AppText variant="label" tone="night" tabular>
                    {celebration.milestone.percent}%
                  </AppText>
                )}
              </ProgressRing>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="eyebrow" tone="nightGilt">
                  {celebration.milestone.kind === "finished" ? "Book finished" : "Milestone"}
                </AppText>
                <AppText variant="headline" tone="night" style={{ fontSize: 24, lineHeight: 28 }}>
                  {celebration.milestone.title}
                </AppText>
                <AppText variant="caption" tone="nightMuted" numberOfLines={2}>
                  {celebration.bookTitle}
                  {celebration.detail ? ` · ${celebration.detail}` : ""}
                </AppText>
              </View>
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  return useContext(FeedbackContext);
}

const styles = StyleSheet.create({
  toastWrap: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: 24 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    maxWidth: 460,
  },
  cardWrap: { position: "absolute", left: 0, right: 0 },
  card: { flexDirection: "row", alignItems: "center", borderWidth: StyleSheet.hairlineWidth },
});
