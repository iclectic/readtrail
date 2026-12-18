import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

/**
 * Trigger a light haptic feedback for button presses.
 */
export function lightHaptic() {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

/**
 * Trigger a medium haptic feedback for confirmations.
 */
export function mediumHaptic() {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }
}

/**
 * Trigger a success haptic feedback.
 */
export function successHaptic() {
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
}

/**
 * Trigger a warning haptic feedback.
 */
export function warningHaptic() {
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }
}

/**
 * Trigger an error haptic feedback.
 */
export function errorHaptic() {
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }
}

/**
 * Selection tick — a value stepping past a detent (segmented control, chip,
 * stepper). One per semantic event, always paired with a visual change.
 */
export function selectionHaptic() {
  if (Platform.OS !== "web") {
    void Haptics.selectionAsync();
  }
}
