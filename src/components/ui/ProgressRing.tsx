import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { DURATION, EASE_OUT, useTheme } from "../../theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  percent: number;
  size?: number;
  stroke?: number;
  tone?: "accent" | "gilt" | "night" | "nightGilt";
  /** Draw from 0 when first shown. */
  animateOnMount?: boolean;
  /** Delay for staggered groups of rings (ms). */
  delay?: number;
  children?: React.ReactNode;
  accessibilityLabel?: string;
};

/**
 * Circular progress drawn with SVG. The arc length is an animated prop
 * (strokeDashoffset) driven on the UI thread; nothing re-renders in React
 * while it moves. Round caps, starting at twelve o'clock.
 */
export function ProgressRing({
  percent,
  size = 64,
  stroke = 6,
  tone = "accent",
  animateOnMount = true,
  delay = 0,
  children,
  accessibilityLabel,
}: Props) {
  const { colors, reduceMotion } = useTheme();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const animate = animateOnMount && !reduceMotion;
  const progress = useSharedValue(animate ? 0 : clamped / 100);
  const first = useRef(true);

  useEffect(() => {
    const target = clamped / 100;
    if (first.current) {
      first.current = false;
      if (!animate) return;
      progress.set(
        withDelay(delay, withTiming(target, { duration: DURATION.progress + 180, easing: EASE_OUT }))
      );
      return;
    }
    progress.set(
      reduceMotion ? target : withTiming(target, { duration: DURATION.progress, easing: EASE_OUT })
    );
  }, [clamped, animate, delay, reduceMotion, progress]);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.get()),
    strokeOpacity: progress.get() < 0.002 ? 0 : 1,
  }));

  const trackColor = {
    accent: colors.line,
    gilt: colors.giltSoft,
    night: colors.nightLine,
    nightGilt: colors.nightLine,
  }[tone];
  const arcColor = {
    accent: colors.accent,
    gilt: colors.gilt,
    night: colors.nightInk,
    nightGilt: colors.nightGilt,
  }[tone];

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? "progressbar" : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={accessibilityLabel ? { min: 0, max: 100, now: Math.round(clamped) } : undefined}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={arcColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={arcProps}
        />
      </Svg>
      {children ? <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  svg: { transform: [{ rotate: "-90deg" }] },
  center: { alignItems: "center", justifyContent: "center" },
});
