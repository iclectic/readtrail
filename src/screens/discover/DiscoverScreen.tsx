import React, { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Book } from "../../domain/types";
import type { RootTabParamList } from "../../types/navigation";
import { getAllBooks } from "../../db";
import { recommendFromLibrary } from "../../services/recommendations";
import {
  lookupBookByIsbn,
  searchBookMetadata,
  type BookMetadataResult,
} from "../../services/metadata";
import {
  AppText,
  BookCover,
  Button,
  EmptyState,
  IconButton,
  SearchField,
  SegmentedControl,
  SkeletonBookRow,
  Touchable,
} from "../../components";
import { enterStaggered, useTheme } from "../../theme";
import { t } from "../../i18n";
import { logger } from "../../utils/logger";

export function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const copy = t();
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const [recommendations, setRecommendations] = useState<
    { book: Book; reason: string }[]
  >([]);
  const [mode, setMode] = useState<"title" | "isbn">("title");
  const [query, setQuery] = useState("");
  const [isbn, setIsbn] = useState("");
  const [results, setResults] = useState<BookMetadataResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offlineHint, setOfflineHint] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const books = await getAllBooks();
          setRecommendations(recommendFromLibrary(books));
        } catch (e) {
          logger.error("[discover] recommendations failed", e);
        }
      })();
    }, [])
  );

  async function onSearch() {
    setLoading(true);
    setError(null);
    setOfflineHint(false);
    try {
      const { results: found, errors } = await searchBookMetadata(query);
      setResults(found);
      if (found.length === 0) {
        const message =
          errors[0] ??
          "No catalogue matches. Try another title or add the book manually.";
        setError(message);
        if (/offline|network|fetch|internet/i.test(message)) {
          setOfflineHint(true);
        }
      }
    } catch {
      setOfflineHint(true);
      setError("Catalogue search is unavailable offline. Your library still works.");
    } finally {
      setLoading(false);
    }
  }

  async function onIsbn() {
    setLoading(true);
    setError(null);
    setOfflineHint(false);
    try {
      const { result, errors } = await lookupBookByIsbn(isbn);
      setResults(result ? [result] : []);
      if (!result) {
        const message = errors[0] ?? "No book found for that ISBN.";
        setError(message);
        if (/offline|network|fetch|internet/i.test(message)) {
          setOfflineHint(true);
        }
      }
    } catch {
      setOfflineHint(true);
      setError("ISBN lookup is unavailable offline. Add the book manually instead.");
    } finally {
      setLoading(false);
    }
  }

  function openPrefill(item: BookMetadataResult) {
    navigation.navigate("LibraryTab", {
      screen: "AddEditBook",
      params: {
        prefill: {
          title: item.title,
          author: item.authors.join(", "),
          totalPages: item.pageCount ?? undefined,
          isbn: item.isbn ?? undefined,
          publisher: item.publisher ?? undefined,
          publishedYear: item.publishedYear ?? undefined,
          description: item.description ?? undefined,
          coverUri: item.coverUrl ?? undefined,
          genre: item.subjects?.[0],
        },
      },
    });
  }

  function openBook(book: Book) {
    navigation.navigate("LibraryTab", {
      screen: "BookDetails",
      params: { bookId: book.id, preview: { title: book.title, author: book.author, coverUri: book.coverUri } },
      initial: false,
    });
  }

  const issue = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const [feature, ...rest] = recommendations;
  const showingResults = results.length > 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.md,
        paddingHorizontal: spacing.md + 4,
        paddingBottom: spacing.xxl,
        gap: spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {/* Masthead */}
      <View style={{ gap: spacing.xs }}>
        <View style={[styles.rule, { borderColor: colors.ink }]}>
          <AppText variant="eyebrow">ReadTrail Review</AppText>
          <AppText variant="eyebrow" tone="subtle">
            {issue}
          </AppText>
        </View>
        <AppText variant="hero" accessibilityRole="header">
          Discover
        </AppText>
        <AppText variant="quote" tone="muted">
          Search the catalogues, or let your own shelves suggest what comes next.
        </AppText>
      </View>

      {/* Search */}
      <View style={{ gap: spacing.sm }}>
        <SegmentedControl
          accessibilityLabel="Search by"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError(null);
          }}
          segments={[
            { value: "title", label: "Title" },
            { value: "isbn", label: "ISBN" },
          ]}
        />
        {mode === "title" ? (
          <SearchField
            label="Search titles"
            value={query}
            onChangeText={setQuery}
            placeholder="e.g. Middlemarch"
            autoCapitalize="sentences"
            returnKeyType="search"
            onSubmitEditing={() => query.trim() && void onSearch()}
          />
        ) : (
          <SearchField
            label="ISBN"
            value={isbn}
            onChangeText={setIsbn}
            placeholder="978…"
            autoCapitalize="characters"
            keyboardType="number-pad"
            returnKeyType="search"
            onSubmitEditing={() => isbn.trim() && void onIsbn()}
          />
        )}
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Button
              label={mode === "title" ? "Search catalogues" : "Look up ISBN"}
              icon="search"
              loading={loading}
              disabled={mode === "title" ? !query.trim() : !isbn.trim()}
              onPress={mode === "title" ? onSearch : onIsbn}
            />
          </View>
          <IconButton
            icon="barcode-outline"
            label="Scan ISBN barcode"
            variant="outline"
            size={48}
            onPress={() => navigation.navigate("LibraryTab", { screen: "BarcodeScan", initial: false })}
          />
        </View>
        {offlineHint ? (
          <View
            style={[styles.notice, { backgroundColor: colors.accentSoft, borderRadius: radii.md, padding: spacing.sm }]}
            accessibilityRole="summary"
          >
            <AppText variant="caption" tone="ink">
              {copy.common.offline} Catalogue search needs a connection; recommendations below are local.
            </AppText>
          </View>
        ) : null}
        {error && !offlineHint ? (
          <AppText variant="caption" tone="warning" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </View>

      {showingResults ? (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.between}>
            <AppText variant="headline" accessibilityRole="header">
              From the catalogues
            </AppText>
            <Button label="Clear" variant="quiet" size="sm" block={false} onPress={() => setResults([])} />
          </View>
          {results.map((item, index) => (
            <Animated.View
              key={`${item.source}-${item.isbn ?? item.title}-${index}`}
              entering={reduceMotion ? undefined : enterStaggered(index)}
            >
              <Touchable
                onPress={() => openPrefill(item)}
                accessibilityRole="button"
                accessibilityLabel={`Add ${item.title} to library`}
                style={[styles.result, { borderBottomColor: colors.line, paddingVertical: spacing.sm }]}
              >
                <BookCover uri={item.coverUrl} title={item.title} author={item.authors[0]} size="sm" />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="subtitle" numberOfLines={2}>
                    {item.title}
                  </AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={1}>
                    {item.authors.join(", ") || "Unknown author"}
                    {item.publishedYear ? ` · ${item.publishedYear}` : ""}
                  </AppText>
                  <AppText variant="label" tone="accent">
                    Add to library
                  </AppText>
                </View>
              </Touchable>
            </Animated.View>
          ))}
        </View>
      ) : null}

      {loading && !showingResults ? (
        <View style={{ gap: spacing.sm }}>
          <SkeletonBookRow />
          <SkeletonBookRow />
        </View>
      ) : null}

      {/* Editorial: from your own library */}
      <View style={{ gap: spacing.md }}>
        <View style={[styles.rule, { borderColor: colors.line }]}>
          <AppText variant="eyebrow" tone="subtle">
            From your shelves
          </AppText>
        </View>
        {feature ? (
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={`${feature.book.title}. ${feature.reason}`}
            accessibilityHint="Opens book details"
            onPress={() => openBook(feature.book)}
            pressedScale={0.98}
            style={[
              styles.feature,
              { backgroundColor: colors.night, borderRadius: radii.xl, padding: spacing.lg, gap: spacing.md },
            ]}
          >
            <AppText variant="eyebrow" tone="nightGilt">
              Next up
            </AppText>
            <View style={styles.featureBody}>
              <BookCover uri={feature.book.coverUri} title={feature.book.title} author={feature.book.author} size="lg" elevated />
              <View style={{ flex: 1, gap: spacing.xs }}>
                <AppText variant="headline" tone="night" numberOfLines={4}>
                  {feature.book.title}
                </AppText>
                <AppText variant="caption" tone="nightMuted">
                  {feature.book.author || "Unknown author"}
                </AppText>
              </View>
            </View>
            <AppText variant="quote" tone="night">
              {feature.reason}
            </AppText>
          </Touchable>
        ) : (
          <EmptyState
            inline
            title="Nothing to recommend yet"
            body="Finish a few books or add titles to Want to read for personalised suggestions."
          />
        )}
        {rest.map((item, index) => (
          <Touchable
            key={item.book.id}
            accessibilityRole="button"
            accessibilityLabel={`${item.book.title}. ${item.reason}`}
            accessibilityHint="Opens book details"
            onPress={() => openBook(item.book)}
            style={[styles.numbered, { borderBottomColor: colors.line, paddingBottom: spacing.md }]}
          >
            <AppText variant="numeral" tone="gilt" tabular style={styles.number}>
              {String(index + 2).padStart(2, "0")}
            </AppText>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="subtitle" numberOfLines={2}>
                {item.book.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                {item.reason}
              </AppText>
            </View>
            <BookCover uri={item.book.coverUri} title={item.book.title} size="xs" />
          </Touchable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rule: {
    borderTopWidth: 2,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  row: { flexDirection: "row", gap: 8, alignItems: "center" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  notice: {},
  result: { flexDirection: "row", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: "center" },
  feature: {},
  featureBody: { flexDirection: "row", gap: 16, alignItems: "flex-end" },
  numbered: { flexDirection: "row", gap: 14, alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth },
  number: { width: 44 },
});
