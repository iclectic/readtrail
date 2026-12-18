import React from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { LibraryStackParamList } from "../types/navigation";
import { LibraryHomeScreen } from "../screens/library/LibraryHomeScreen";
import { BookDetailsScreen } from "../screens/library/BookDetailsScreen";
import { AddEditBookScreen } from "../screens/library/AddEditBookScreen";
import { UpdateProgressScreen } from "../screens/library/UpdateProgressScreen";
import { ReadingSessionScreen } from "../screens/library/ReadingSessionScreen";
import { NotesListScreen } from "../screens/notes/NotesListScreen";
import { NoteEditorScreen } from "../screens/notes/NoteEditorScreen";
import { CollectionsScreen } from "../screens/library/CollectionsScreen";
import { BarcodeScanScreen } from "../screens/library/BarcodeScanScreen";
import { ReadingMemoryScreen } from "../screens/memory/ReadingMemoryScreen";
import { DuplicatesScreen } from "../screens/library/DuplicatesScreen";
import { AnnualReportScreen } from "../screens/stats/AnnualReportScreen";
import { ReadingCalendarScreen } from "../screens/stats/ReadingCalendarScreen";
import { IconButton } from "../components";
import { useTheme } from "../theme";
import { stackScreenOptions } from "./stackOptions";

const Stack = createNativeStackNavigator<LibraryStackParamList>();

export function LibraryStack() {
  const { colors, typography, reduceMotion } = useTheme();

  /** Short, abandonable tasks open as sheets; iOS sheets get an explicit close. */
  const sheet = (title: string) =>
    ({ navigation }: { navigation: { goBack: () => void } }) => ({
      title,
      presentation: "modal" as const,
      animation: reduceMotion ? ("fade" as const) : ("default" as const),
      headerLeft:
        Platform.OS === "ios"
          ? () => (
              <IconButton icon="close" label="Close" variant="plain" onPress={() => navigation.goBack()} />
            )
          : undefined,
    });

  return (
    <Stack.Navigator screenOptions={stackScreenOptions(colors, typography, reduceMotion)}>
      <Stack.Screen name="LibraryHome" component={LibraryHomeScreen} options={{ headerShown: false, title: "Library" }} />
      <Stack.Screen
        name="BookDetails"
        component={BookDetailsScreen}
        options={({ navigation, route }) => ({
          title: "",
          // The screen crossfades so the cover flight can land on a still target.
          animation: "fade",
          animationMatchesGesture: true,
          headerRight: () => (
            <IconButton
              icon="create-outline"
              label="Edit book"
              variant="outline"
              onPress={() => navigation.navigate("AddEditBook", { bookId: route.params.bookId })}
            />
          ),
        })}
      />
      <Stack.Screen name="AddEditBook" component={AddEditBookScreen} />
      <Stack.Screen name="UpdateProgress" component={UpdateProgressScreen} options={sheet("Log progress")} />
      <Stack.Screen
        name="ReadingSession"
        component={ReadingSessionScreen}
        options={{ title: "Reading session" }}
      />
      <Stack.Screen name="NotesList" component={NotesListScreen} options={{ title: "Journal" }} />
      <Stack.Screen name="NoteEditor" component={NoteEditorScreen} options={sheet("Note")} />
      <Stack.Screen name="Collections" component={CollectionsScreen} options={{ title: "" }} />
      <Stack.Screen
        name="BarcodeScan"
        component={BarcodeScanScreen}
        options={{
          title: "Scan ISBN",
          headerShown: true,
          headerTransparent: true,
          headerTintColor: "#FFFFFF",
          headerTitleStyle: {
            color: "#FFFFFF",
            fontFamily: typography.headline.fontFamily,
            fontSize: 21,
            fontWeight: "400",
          },
        }}
      />
      <Stack.Screen name="ReadingMemory" component={ReadingMemoryScreen} options={{ title: "" }} />
      <Stack.Screen name="Duplicates" component={DuplicatesScreen} options={{ title: "" }} />
      <Stack.Screen
        name="AnnualReport"
        component={AnnualReportScreen}
        options={{ title: "Annual report", headerShown: false }}
      />
      <Stack.Screen name="ReadingCalendar" component={ReadingCalendarScreen} options={{ title: "" }} />
    </Stack.Navigator>
  );
}
