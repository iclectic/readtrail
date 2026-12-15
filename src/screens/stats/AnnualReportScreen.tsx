import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, Share, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import {
  getAllBooks,
  getAllProgressEntries,
  getAllSessions,
} from "../../db";
import { calculateStreak } from "../../domain/streaks";
import {
  buildAnnualReport,
  formatAnnualReportText,
} from "../../domain/charts";
import { AppText, BarChart, Button, ScreenHeader, SectionHeader, Skeleton } from "../../components";
import { useTheme } from "../../theme";
import { formatDuration } from "../../domain/analytics";
import { logger } from "../../utils/logger";
import { successHaptic } from "../../utils/haptics";

export function AnnualReportScreen() {
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii } = useTheme();
  const year = new Date().getFullYear();
  const cardRef = useRef<View>(null);
  const [report, setReport] = useState<ReturnType<typeof buildAnnualReport> | null>(
    null
  );
  const [sharingImage, setSharingImage] = useState(false);

  const load = useCallback(async () => {
    try {
      const [books, entries, sessions] = await Promise.all([
        getAllBooks(),
        getAllProgressEntries(),
        getAllSessions(),
      ]);
      const streak = calculateStreak([
        ...entries.map((e) => e.createdAt),
        ...sessions.map((s) => s.startedAt),
      ]);
      setReport(buildAnnualReport(year, books, entries, sessions, streak.longest));
    } catch (e) {
      logger.error("[annual-report] load failed", e);
    }
  }, [year]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const chartItems = useMemo(
    () =>
      (report?.monthly ?? []).map((m) => ({
        label: m.label.split(" ")[0] ?? m.label,
        value: m.pages,
      })),
    [report]
  );

  async function onShareText() {
    if (!report) return;
    try {
      await Share.share({
        message: formatAnnualReportText(report),
        title: `ReadTrail ${report.year}`,
      });
      successHaptic();
    } catch {
      Alert.alert("Share failed", "Could not open the share sheet.");
    }
  }

  async function onShareImage() {
    if (!report || !cardRef.current) return;
    setSharingImage(true);
    try {
      const uri = await captureRef(cardRef, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Sharing unavailable", "Could not share the image on this device.");
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: `ReadTrail ${report.year}`,
      });
      successHaptic();
    } catch (e) {
      logger.error("[annual-report] image share failed", e);
      Alert.alert(
        "Could not create image",
        "Try sharing the text summary instead."
      );
    } finally {
      setSharingImage(false);
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingTop: spacing.sm,
        paddingBottom: insets.bottom + spacing.xl,
        paddingHorizontal: spacing.md + 4,
        gap: spacing.lg,
      }}
    >
      <ScreenHeader
        compact
        eyebrow="Annual report"
        title={`${year} reading year`}
        subtitle="A private summary from your local history. Share only if you choose to."
      />

      {report ? (
        <>
          {/* The share card: what gets captured as an image. */}
          <View
            ref={cardRef}
            collapsable={false}
            style={[
              styles.shareCard,
              { backgroundColor: colors.night, borderRadius: radii.xl, padding: spacing.lg, gap: spacing.lg },
            ]}
          >
            <View style={styles.between}>
              <AppText variant="eyebrow" tone="nightGilt">
                ReadTrail
              </AppText>
              <AppText variant="eyebrow" tone="nightMuted">
                Year in review
              </AppText>
            </View>
            <View>
              <AppText variant="hero" tone="nightGilt" tabular style={styles.bigNumber}>
                {report.booksFinished}
              </AppText>
              <AppText variant="headline" tone="night">
                {report.booksFinished === 1 ? "book" : "books"} finished in {report.year}
              </AppText>
            </View>
            <View style={[styles.statGrid, { borderTopColor: colors.nightLine }]}>
              <ShareStat label="Pages" value={report.pagesAdvanced.toLocaleString("en-GB")} />
              <ShareStat label="Time" value={formatDuration(report.readingMinutes * 60)} />
              <ShareStat label="Best streak" value={`${report.longestStreak} days`} />
            </View>
            {report.topAuthors[0] ? (
              <AppText variant="quote" tone="night">
                Most often in the company of {report.topAuthors[0].author}.
              </AppText>
            ) : null}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button label="Share image" icon="image-outline" loading={sharingImage} onPress={onShareImage} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Share text" icon="share-outline" variant="secondary" onPress={onShareText} />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <SectionHeader title="Pages by month" serif />
            <BarChart title="Pages by month" items={chartItems} valueSuffix=" pages" />
          </View>

          {report.topAuthors.length > 0 ? (
            <View style={{ gap: spacing.xs }}>
              <SectionHeader title="Top authors" serif />
              {report.topAuthors.map((row, i) => (
                <View
                  key={row.author}
                  style={[styles.author, { borderBottomColor: colors.line }]}
                  accessible
                  accessibilityLabel={`${i + 1}. ${row.author}, ${row.count}`}
                >
                  <AppText variant="numeral" tone="gilt" tabular style={{ width: 36 }}>
                    {i + 1}
                  </AppText>
                  <AppText variant="body" style={{ flex: 1 }} numberOfLines={1}>
                    {row.author}
                  </AppText>
                  <AppText variant="label" tone="subtle" tabular>
                    {row.count}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <View style={{ gap: spacing.md }} accessibilityLabel="Loading your year">
          <Skeleton height={300} radius={radii.xl} />
          <Skeleton height={140} radius={radii.lg} />
        </View>
      )}
    </ScrollView>
  );
}

function ShareStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="subtitle" tone="night" tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="caption" tone="nightMuted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  shareCard: {},
  between: { flexDirection: "row", justifyContent: "space-between" },
  bigNumber: { fontSize: 88, lineHeight: 92 },
  statGrid: { flexDirection: "row", gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16 },
  row: { flexDirection: "row", gap: 8 },
  author: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
