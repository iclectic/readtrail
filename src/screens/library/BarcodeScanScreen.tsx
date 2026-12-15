import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { CameraView, useCameraPermissions } from "expo-camera";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { LibraryStackParamList } from "../../types/navigation";
import { lookupBookByIsbn } from "../../services/metadata";
import { AppText, Button, EmptyState, IconButton } from "../../components";
import { useTheme } from "../../theme";
import { successHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "BarcodeScan">;

function looksLikeIsbn(value: string): boolean {
  const clean = value.replace(/[^0-9Xx]/g, "");
  return clean.length === 10 || clean.length === 13;
}

export function BarcodeScanScreen({ navigation }: Props) {
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [torch, setTorch] = useState(false);

  const onBarcode = useCallback(
    async ({ data }: { data: string }) => {
      if (busy) return;
      if (!looksLikeIsbn(data)) return;

      setBusy(true);
      try {
        const isbn = data.replace(/[^0-9Xx]/g, "");
        const { result, errors } = await lookupBookByIsbn(isbn);
        successHaptic();

        if (result) {
          navigation.replace("AddEditBook", {
            prefill: {
              title: result.title,
              author: result.authors.join(", "),
              totalPages: result.pageCount ?? undefined,
              isbn: result.isbn ?? isbn,
              publisher: result.publisher ?? undefined,
              publishedYear: result.publishedYear ?? undefined,
              description: result.description ?? undefined,
              coverUri: result.coverUrl ?? undefined,
              genre: result.subjects?.[0],
            },
          });
          return;
        }

        Alert.alert(
          "ISBN scanned",
          errors[0] ??
            "No catalogue match was found. You can still save the ISBN and fill in the details.",
          [
            {
              text: "Enter manually",
              onPress: () =>
                navigation.replace("AddEditBook", { prefill: { isbn } }),
            },
            {
              text: "Scan again",
              onPress: () => setBusy(false),
            },
          ]
        );
      } catch (e) {
        logger.error("[barcode] lookup failed", e);
        Alert.alert(
          "Lookup unavailable",
          "The ISBN was scanned, but catalogue lookup failed. Continue with manual entry?",
          [
            {
              text: "Manual entry",
              onPress: () =>
                navigation.replace("AddEditBook", {
                  prefill: { isbn: data.replace(/[^0-9Xx]/g, "") },
                }),
            },
            { text: "Try again", onPress: () => setBusy(false) },
          ]
        );
      }
    },
    [busy, navigation]
  );

  if (!permission) {
    return (
      <View
        style={[styles.center, { backgroundColor: colors.paper }]}
        accessibilityRole="progressbar"
        accessibilityLabel="Checking camera permission"
      >
        <AppText variant="body" tone="muted">
          Checking camera permission…
        </AppText>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.paper, paddingTop: insets.top + 56 }]}>
        <EmptyState
          art="scan-outline"
          title="Camera access"
          body="ReadTrail uses the camera only to scan ISBN barcodes on physical books. Nothing is uploaded except the optional catalogue lookup you already use when entering an ISBN."
          actionLabel="Allow camera"
          onAction={() => void requestPermission()}
        />
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.lg }}>
          <Button label="Enter ISBN manually" variant="ghost" onPress={() => navigation.replace("AddEditBook")} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: "#000" }]} accessibilityLabel="ISBN barcode scanner">
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"],
        }}
        onBarcodeScanned={busy ? undefined : onBarcode}
        accessible
        accessibilityLabel="Camera viewfinder for ISBN barcodes"
      />
      <View style={[styles.overlay, { paddingTop: insets.top + 64, paddingBottom: insets.bottom + spacing.lg, paddingHorizontal: spacing.lg }]}>
        <AppText variant="subtitle" align="center" style={styles.white} accessibilityRole="header">
          Align the ISBN barcode inside the frame
        </AppText>

        <View style={styles.frame} accessible accessibilityLabel="Barcode alignment frame">
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
          {busy ? (
            <View style={[styles.busy, { borderRadius: radii.md }]} accessibilityLiveRegion="polite" accessibilityLabel="Looking up ISBN">
              <ActivityIndicator color="#fff" />
              <AppText variant="label" style={styles.white}>
                Looking up ISBN…
              </AppText>
            </View>
          ) : (
            <Animated.View
              style={[
                styles.scanLine,
                { backgroundColor: colors.nightGilt },
                reduceMotion
                  ? { top: FRAME_HEIGHT / 2 }
                  : {
                      animationName: SCAN,
                      animationDuration: 1600,
                      animationIterationCount: "infinite",
                      animationDirection: "alternate",
                      animationTimingFunction: "ease-in-out",
                    },
              ]}
            />
          )}
        </View>

        <View style={styles.controls}>
          <IconButton
            icon={torch ? "flashlight" : "flashlight-outline"}
            label={torch ? "Torch off" : "Torch on"}
            variant="night"
            size={52}
            onPress={() => setTorch((v) => !v)}
            accessibilityState={{ selected: torch }}
          />
          <View style={{ flex: 1 }}>
            <Button label="Enter ISBN manually" variant="night" onPress={() => navigation.replace("AddEditBook")} />
          </View>
        </View>
      </View>
    </View>
  );
}

const FRAME_HEIGHT = 160;
const SCAN = {
  from: { transform: [{ translateY: 12 }] },
  to: { transform: [{ translateY: FRAME_HEIGHT - 14 }] },
};
const CORNER = 28;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  white: { color: "#FFFFFF" },
  overlay: { flex: 1, justifyContent: "space-between", backgroundColor: "rgba(0,0,0,0.35)" },
  frame: { alignSelf: "center", width: "86%", height: FRAME_HEIGHT },
  corner: { position: "absolute", width: CORNER, height: CORNER, borderColor: "#FFFFFF" },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 14 },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 14 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 14 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 14 },
  scanLine: { position: "absolute", left: 16, right: 16, height: 2, borderRadius: 1, opacity: 0.9 },
  busy: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  controls: { flexDirection: "row", alignItems: "center", gap: 12 },
});
