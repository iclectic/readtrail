import React, { useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Application from "expo-application";
import { clearAllData } from "../../db";
import {
  exportBackupToShareSheet,
  importBackup,
  parseBackupJson,
} from "../../services/backupService";
import { exportLibraryCsv, importLibraryCsv } from "../../services/csvService";
import { exportNotesMarkdown } from "../../services/notesExportService";
import { trackEvent } from "../../services/analyticsEvents";
import {
  AppText,
  Button,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  Surface,
  TextField,
  useFeedback,
} from "../../components";
import { useTheme } from "../../theme";
import { useAppSettings } from "../../context/AppSettingsContext";
import { syncReminderSchedule } from "../../services/reminderService";
import { lightHaptic, warningHaptic, successHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";
import type { AppSettings } from "../../domain/types";
import {
  backupReminderCopy,
  shouldPromptBackup,
} from "../../domain/backupReminder";
import type { SettingsStackParamList } from "../../navigation/SettingsStack";
import {
  appStoreUrl,
  playStoreUrl,
  privacyPolicyUrl,
  supportMailto,
} from "../../config/release";
import { seedScreenshotLibrary } from "../../db/seedScreenshot";

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const { colors, spacing, radii } = useTheme();
  const { settings, save } = useAppSettings();
  const { toast } = useFeedback();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [csvBusy, setCsvBusy] = useState(false);
  const [notesBusy, setNotesBusy] = useState(false);

  const appVersionText = useMemo(() => {
    const v = Application.nativeApplicationVersion ?? "1.0.0";
    const b = Application.nativeBuildVersion;
    return b ? `${v} (${b})` : v;
  }, []);

  const showBackupReminder = shouldPromptBackup(settings?.lastBackupAt);

  async function markBackupCompleted() {
    await save({ lastBackupAt: new Date().toISOString() });
  }

  async function onExport() {
    try {
      setExporting(true);
      await exportBackupToShareSheet(appVersionText);
      await markBackupCompleted();
      await trackEvent("export_completed", { format: "json" });
      successHaptic();
      toast("Backup exported");
    } catch (e) {
      logger.error("[settings] export failed", e);
      Alert.alert(
        "Export failed",
        e instanceof Error ? e.message : "Could not export your data."
      );
    } finally {
      setExporting(false);
    }
  }

  async function onExportCsv() {
    try {
      setCsvBusy(true);
      await exportLibraryCsv();
      await markBackupCompleted();
      await trackEvent("export_completed", { format: "csv" });
      successHaptic();
    } catch (e) {
      Alert.alert(
        "CSV export failed",
        e instanceof Error ? e.message : "Could not export CSV."
      );
    } finally {
      setCsvBusy(false);
    }
  }

  async function onImportCsv() {
    try {
      setCsvBusy(true);
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "text/plain", "*/*"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const raw = await FileSystem.readAsStringAsync(picked.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const result = await importLibraryCsv(raw, "skip_existing");
      await trackEvent("import_completed", { format: "csv", imported: result.imported });
      successHaptic();
      toast(
        `Imported ${result.imported} book${result.imported === 1 ? "" : "s"}; skipped ${result.skipped} existing`
      );
    } catch (e) {
      Alert.alert(
        "CSV import failed",
        e instanceof Error ? e.message : "Could not import this CSV file."
      );
    } finally {
      setCsvBusy(false);
    }
  }

  async function onExportNotes() {
    try {
      setNotesBusy(true);
      await exportNotesMarkdown();
      await markBackupCompleted();
      successHaptic();
    } catch (e) {
      Alert.alert(
        "Notes export failed",
        e instanceof Error ? e.message : "Could not export notes."
      );
    } finally {
      setNotesBusy(false);
    }
  }

  async function onImport() {
    try {
      setImporting(true);
      const picked = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;

      warningHaptic();
      Alert.alert(
        "Replace local data?",
        "Importing a backup will replace books, progress, notes, goals and settings on this device. This cannot be undone.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Import",
            style: "destructive",
            onPress: async () => {
              try {
                const uri = picked.assets![0]!.uri;
                const raw = await FileSystem.readAsStringAsync(uri, {
                  encoding: FileSystem.EncodingType.UTF8,
                });
                const backup = parseBackupJson(raw);
                const result = await importBackup(backup);
                await trackEvent("import_completed", {
                  format: "json",
                  books: result.books,
                });
                successHaptic();
                toast(
                  `Restored ${result.books} books, ${result.progressEntries} entries, ${result.notes} notes and ${result.sessions} sessions`
                );
              } catch (e) {
                logger.error("[settings] import failed", e);
                Alert.alert(
                  "Import failed",
                  e instanceof Error ? e.message : "Could not import this file."
                );
              }
            },
          },
        ]
      );
    } catch (e) {
      logger.error("[settings] document picker failed", e);
      Alert.alert("Import unavailable", "Could not open a backup file.");
    } finally {
      setImporting(false);
    }
  }

  function confirmClearData() {
    warningHaptic();
    Alert.alert(
      "Clear all data",
      "Are you sure you want to delete all books, progress, notes, sessions and goals? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete everything",
          style: "destructive",
          onPress: handleClearData,
        },
      ]
    );
  }

  async function handleClearData() {
    try {
      setClearing(true);
      await clearAllData();
      successHaptic();
      toast("All local data deleted");
    } catch (e) {
      logger.error("[settings] clear data failed", e);
      Alert.alert("Error", "Could not clear your data.");
    } finally {
      setClearing(false);
    }
  }

  function handleRateApp() {
    lightHaptic();
    const url =
      Platform.OS === "ios" ? appStoreUrl() : Platform.OS === "android" ? playStoreUrl() : null;
    if (!url) {
      Alert.alert(
        "Rate ReadTrail",
        "The app is not published yet. Once the store listing is live, set the IDs in the release config and this button will open the store page.",
        [{ text: "OK" }]
      );
      return;
    }
    Linking.openURL(url).catch(() => {
      Alert.alert("Error", "Could not open the store page.");
    });
  }

  function handleContact() {
    lightHaptic();
    Linking.openURL(supportMailto()).catch(() => {
      Alert.alert("Error", "Could not open the email app.");
    });
  }

  function handleOpenPrivacyUrl() {
    lightHaptic();
    const url = privacyPolicyUrl();
    if (!url) {
      navigation.navigate("Privacy");
      return;
    }
    Linking.openURL(url).catch(() => {
      navigation.navigate("Privacy");
    });
  }

  async function setTheme(theme: AppSettings["theme"]) {
    await save({ theme });
  }

  async function setDailyReminder(enabled: boolean) {
    const next = await save({ dailyReminderEnabled: enabled });
    const result = await syncReminderSchedule(next);
    if (enabled && !result.ok) {
      await save({ dailyReminderEnabled: false });
      Alert.alert("Reminders unavailable", result.message ?? "Permission was not granted.");
      return;
    }
    if (enabled) {
      await trackEvent("reminder_enabled");
      successHaptic();
      toast(
        `Reminder on · around ${String(next.dailyReminderHour).padStart(2, "0")}:${String(next.dailyReminderMinute).padStart(2, "0")} each day`
      );
    }
  }

  async function saveReminderTime(hourText: string, minuteText: string) {
    const hour = Number(hourText);
    const minute = Number(minuteText);
    if (
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      Alert.alert("Invalid time", "Use a 24-hour time such as 20:00.");
      return;
    }
    const next = await save({ dailyReminderHour: hour, dailyReminderMinute: minute });
    if (next.dailyReminderEnabled) {
      const result = await syncReminderSchedule(next);
      if (!result.ok) {
        Alert.alert("Could not update reminder", result.message ?? "Please try again.");
        return;
      }
    }
    successHaptic();
    toast("Reminder time saved");
  }

  const themeValue = settings?.theme ?? "system";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.md + 4,
        gap: spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader inset eyebrow={`ReadTrail ${appVersionText}`} title="Settings" />

      {showBackupReminder ? (
        <View
          style={[styles.reminder, { backgroundColor: colors.giltSoft, borderRadius: radii.lg, padding: spacing.md, gap: spacing.sm }]}
          accessibilityRole="summary"
        >
          <AppText variant="eyebrow" tone="gilt">
            Backup reminder
          </AppText>
          <AppText variant="body">{backupReminderCopy(settings?.lastBackupAt)}</AppText>
          <Button label="Export JSON now" icon="download-outline" variant="secondary" size="sm" block={false} loading={exporting} onPress={onExport} />
        </View>
      ) : null}

      <Group title="Appearance">
        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          <SegmentedControl
            accessibilityLabel="Theme"
            value={themeValue}
            onChange={(theme) => void setTheme(theme)}
            segments={[
              { value: "system", label: "System" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
        </View>
        <ListRow
          title="Reduce motion"
          subtitle="Swap movement for simple fades"
          icon="accessibility-outline"
          divider
          switchValue={settings?.reduceMotion ?? false}
          onSwitchChange={(value) => void save({ reduceMotion: value })}
        />
      </Group>

      <Group
        title="Habits"
        footer="Optional local notifications only. ReadTrail asks for permission when you enable reminders, and you can turn them off here at any time."
      >
        <ListRow
          title="Streak tracking"
          icon="flame-outline"
          iconTone="gilt"
          switchValue={settings?.streakTrackingEnabled ?? true}
          onSwitchChange={(value) => void save({ streakTrackingEnabled: value })}
        />
        <ListRow
          title="Daily reminder"
          icon="notifications-outline"
          divider
          switchValue={settings?.dailyReminderEnabled ?? false}
          onSwitchChange={(value) => void setDailyReminder(value)}
        />
        <ReminderTimeEditor
          hour={settings?.dailyReminderHour ?? 20}
          minute={settings?.dailyReminderMinute ?? 0}
          onSave={saveReminderTime}
        />
      </Group>

      <Group
        title="Backup and restore"
        footer={
          settings?.lastBackupAt
            ? `Last backup ${new Date(settings.lastBackupAt).toLocaleString("en-GB")}. Import restores data you previously exported.`
            : "Export a full JSON backup, a CSV library sheet, or Markdown notes. Import restores data you previously exported."
        }
      >
        <ListRow title="Export JSON backup" icon="download-outline" loading={exporting} onPress={() => void onExport()} />
        <ListRow title="Import JSON backup" icon="push-outline" divider loading={importing} onPress={() => void onImport()} />
        <ListRow title="Export CSV" icon="grid-outline" divider loading={csvBusy} onPress={() => void onExportCsv()} />
        <ListRow title="Import CSV" icon="document-attach-outline" divider onPress={() => void onImportCsv()} />
        <ListRow title="Export notes" subtitle="Markdown" icon="reader-outline" divider loading={notesBusy} onPress={() => void onExportNotes()} />
      </Group>

      <Group
        title="Privacy"
        footer="Your reading data stays on this device unless you export it. Catalogue search is optional and only runs when you request it. ReadTrail does not require an account for offline use."
      >
        <ListRow title="Privacy notice" icon="shield-checkmark-outline" onPress={() => navigation.navigate("Privacy")} />
        {privacyPolicyUrl() ? (
          <ListRow title="Privacy policy online" icon="open-outline" divider onPress={handleOpenPrivacyUrl} />
        ) : null}
      </Group>

      <Group title="About">
        <ListRow title="Version" icon="information-circle-outline" value={appVersionText} />
        <ListRow title="Send feedback" icon="mail-outline" divider onPress={handleContact} />
        <ListRow title="Rate ReadTrail" icon="star-outline" iconTone="gilt" divider onPress={handleRateApp} />
      </Group>

      {__DEV__ ? (
        <Group
          title="Developer"
          footer="Loads a rich sample library for store screenshots. Only available in development builds. Clear data first if the library is not empty."
        >
          <ListRow
            title="Load screenshot demo library"
            icon="construct-outline"
            iconTone="ink"
            onPress={() => {
              Alert.alert(
                "Load demo library?",
                "Inserts sample books, sessions, notes and goals if the library is empty.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Load",
                    onPress: () => {
                      void (async () => {
                        try {
                          const result = await seedScreenshotLibrary({ onlyIfEmpty: true });
                          if (!result.inserted) {
                            Alert.alert(
                              "Library not empty",
                              `There are already ${result.bookCount} books. Clear all data first, then try again.`
                            );
                            return;
                          }
                          successHaptic();
                          toast("Demo library ready");
                        } catch (e) {
                          Alert.alert(
                            "Seed failed",
                            e instanceof Error ? e.message : "Could not insert demo data."
                          );
                        }
                      })();
                    },
                  },
                ]
              );
            }}
          />
        </Group>
      ) : null}

      <Group title="Danger zone">
        <ListRow
          title={clearing ? "Clearing…" : "Clear all data"}
          icon="trash-outline"
          destructive
          loading={clearing}
          onPress={confirmClearData}
          accessibilityHint="Deletes every book, note and goal on this device"
        />
      </Group>
    </ScrollView>
  );
}

function Group({ title, footer, children }: { title: string; footer?: string; children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="eyebrow" tone="subtle" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>
        {title}
      </AppText>
      <Surface tone="raised" padding={0}>
        {children}
      </Surface>
      {footer ? (
        <AppText variant="caption" tone="subtle" style={{ paddingHorizontal: 4 }}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

function ReminderTimeEditor({
  hour,
  minute,
  onSave,
}: {
  hour: number;
  minute: number;
  onSave: (hour: string, minute: string) => Promise<void>;
}) {
  const { colors, spacing } = useTheme();
  const [hourText, setHourText] = useState(String(hour));
  const [minuteText, setMinuteText] = useState(String(minute).padStart(2, "0"));
  const dirty = Number(hourText) !== hour || Number(minuteText) !== minute;

  return (
    <View style={[styles.time, { borderTopColor: colors.line, padding: spacing.md, gap: spacing.sm }]}>
      <View style={styles.timeRow}>
        <View style={{ flex: 1 }}>
          <TextField
            label="Hour (0–23)"
            accessibilityLabel="Reminder hour, 0 to 23"
            value={hourText}
            onChangeText={setHourText}
            keyboardType="number-pad"
            maxLength={2}
          />
        </View>
        <AppText variant="title" tone="subtle" style={styles.colon}>
          :
        </AppText>
        <View style={{ flex: 1 }}>
          <TextField
            label="Minute (0–59)"
            accessibilityLabel="Reminder minute, 0 to 59"
            value={minuteText}
            onChangeText={setMinuteText}
            keyboardType="number-pad"
            maxLength={2}
          />
        </View>
      </View>
      <Button
        label="Save reminder time"
        variant={dirty ? "primary" : "secondary"}
        size="sm"
        disabled={!dirty}
        onPress={() => void onSave(hourText, minuteText)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  reminder: {},
  time: { borderTopWidth: StyleSheet.hairlineWidth },
  timeRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  colon: { paddingBottom: 12 },
});
