import React, { forwardRef } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import Animated from "react-native-reanimated";
import { coverBindings, coverFoil, useTheme } from "../../theme";
import { AppText } from "../ui/AppText";
import { useCoverFlightHiddenStyle } from "./CoverFlight";

export type CoverSize = "xs" | "sm" | "md" | "lg" | "xl";

export const COVER_SIZES: Record<CoverSize, { width: number; height: number }> = {
  xs: { width: 36, height: 54 },
  sm: { width: 48, height: 72 },
  md: { width: 68, height: 102 },
  lg: { width: 108, height: 162 },
  xl: { width: 148, height: 222 },
};

type Props = {
  uri?: string | null;
  title: string;
  author?: string;
  size?: CoverSize;
  /** Cast a soft shadow, as if the book is standing on the page. */
  elevated?: boolean;
  /** Shared identity for the cover-flight transition (usually the book id). */
  transitionId?: string;
};

/** Stable, cheap string hash → binding colour. */
export function bindingFor(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // FNV's low bits barely vary; fold the high bits down before taking a modulus.
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h ^= h >>> 16;
  return coverBindings[(h >>> 0) % coverBindings.length]!;
}

/**
 * A book cover. Real artwork when we have it; otherwise a generated
 * cloth-bound cover — binding colour derived from the title, foil-stamped
 * serif title, a darker spine strip and a hairline rule. The generated cover
 * also sits underneath artwork while it loads, so there is never a blank box.
 *
 * Books have a hard spine edge and a softer fore-edge: the left corners are
 * tighter than the right.
 */
export const BookCover = forwardRef<View, Props>(function BookCover(
  { uri, title, author, size = "md", elevated = false, transitionId },
  ref
) {
  const { reduceMotion, elevation } = useTheme();
  const dim = COVER_SIZES[size];
  // Title only, so a cover keeps its colour wherever it appears (with or without the author line).
  const binding = bindingFor(title);
  const initial = title.trim().charAt(0).toUpperCase() || "R";
  const hiddenStyle = useCoverFlightHiddenStyle(transitionId);
  const showTitle = size === "md" || size === "lg" || size === "xl";
  const titleSize = Math.max(11, Math.round(dim.width * 0.15));

  return (
    <Animated.View
      ref={ref}
      collapsable={false}
      accessible
      accessibilityRole="image"
      accessibilityLabel={uri ? `Cover of ${title}` : `${title}, generated cover`}
      style={[dim, elevated ? elevation(size === "xl" || size === "lg" ? 3 : 2) : null, hiddenStyle]}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          styles.binding,
          {
            backgroundColor: binding,
            borderTopRightRadius: dim.width * 0.07,
            borderBottomRightRadius: dim.width * 0.07,
          },
        ]}
      >
        <View style={[styles.spine, { width: Math.max(3, dim.width * 0.07) }]} />
        {showTitle ? (
          <View style={[styles.face, { padding: dim.width * 0.11, paddingLeft: dim.width * 0.16 }]}>
            <View style={[styles.rule, { backgroundColor: coverFoil }]} />
            <AppText
              variant="headline"
              numberOfLines={size === "md" ? 3 : 4}
              maxFontSizeMultiplier={1}
              style={{
                color: coverFoil,
                fontSize: titleSize,
                lineHeight: Math.round(titleSize * 1.12),
                letterSpacing: 0,
              }}
            >
              {title}
            </AppText>
            <View style={{ flex: 1 }} />
            {author && size !== "md" ? (
              <AppText
                variant="eyebrow"
                numberOfLines={1}
                maxFontSizeMultiplier={1}
                style={{ color: coverFoil, opacity: 0.8, fontSize: Math.max(8, dim.width * 0.06) }}
              >
                {author}
              </AppText>
            ) : null}
          </View>
        ) : (
          <View style={styles.initialWrap}>
            <AppText
              variant="headline"
              maxFontSizeMultiplier={1}
              style={{ color: coverFoil, fontSize: dim.width * 0.46, lineHeight: dim.width * 0.56 }}
            >
              {initial}
            </AppText>
          </View>
        )}
      </View>
      {uri ? (
        <Image
          source={{ uri }}
          style={[
            StyleSheet.absoluteFill,
            {
              borderTopLeftRadius: 2,
              borderBottomLeftRadius: 2,
              borderTopRightRadius: dim.width * 0.07,
              borderBottomRightRadius: dim.width * 0.07,
            },
          ]}
          contentFit="cover"
          transition={reduceMotion ? 0 : 180}
          cachePolicy="memory-disk"
          accessible={false}
        />
      ) : null}
      {/* Spine crease highlight, drawn over artwork too. */}
      <View pointerEvents="none" style={[styles.crease, { left: Math.max(3, dim.width * 0.07) }]} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  binding: {
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    overflow: "hidden",
  },
  spine: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  crease: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth * 2,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  face: { flex: 1, gap: 6 },
  rule: { height: StyleSheet.hairlineWidth * 2, width: "38%", opacity: 0.7 },
  initialWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingLeft: 3 },
});
