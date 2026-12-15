import React, { useState } from "react";
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated from "react-native-reanimated";
import { CSS_EASE_OUT, DURATION, useTheme } from "../../theme";
import { lightHaptic, selectionHaptic } from "../../utils/haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type TouchableProps = Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** Scale while held. 0.97 by default; keep within 0.95–0.98. */
  pressedScale?: number;
  /** Haptic fired on press-in, the causal moment. */
  haptic?: "selection" | "light";
};

/**
 * The single pressable primitive. Feedback lands on press-in (not on release),
 * as a 3% scale in 120ms with a strong ease-out — a Reanimated CSS transition,
 * so it runs on the UI thread and retargets if the finger lifts mid-flight.
 *
 * Under reduced motion the scale becomes a gentle opacity dim: still feedback,
 * no movement.
 */
export function Touchable({
  style,
  children,
  pressedScale,
  haptic,
  disabled,
  onPressIn,
  onPressOut,
  hitSlop = 8,
  pressRetentionOffset = 16,
  ...rest
}: TouchableProps) {
  const { reduceMotion, motion } = useTheme();
  const [pressed, setPressed] = useState(false);
  const scale = pressedScale ?? motion.pressScale;
  const isDisabled = Boolean(disabled);

  const handlePressIn = (e: GestureResponderEvent) => {
    setPressed(true);
    if (haptic === "selection") selectionHaptic();
    else if (haptic === "light") lightHaptic();
    onPressIn?.(e);
  };
  const handlePressOut = (e: GestureResponderEvent) => {
    setPressed(false);
    onPressOut?.(e);
  };

  return (
    <AnimatedPressable
      disabled={disabled}
      hitSlop={hitSlop}
      pressRetentionOffset={pressRetentionOffset}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        style,
        {
          transform: [{ scale: pressed && !reduceMotion ? scale : 1 }],
          opacity: isDisabled ? 0.45 : pressed && reduceMotion ? 0.7 : 1,
          transitionProperty: ["transform", "opacity"],
          transitionDuration: DURATION.press,
          transitionTimingFunction: CSS_EASE_OUT,
        },
      ]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
