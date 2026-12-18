import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { LibraryStackParamList } from "../../types/navigation";
import {
  BOOK_FORMATS,
  BOOK_STATUSES,
  OWNERSHIP_TYPES,
  type BookFormat,
  type BookStatus,
  type OwnershipType,
} from "../../domain/types";
import { createId } from "../../domain";
import { statusLabel } from "../../domain/progress";
import { createBook, getAllTags, getBookById, getTagsForBook, updateBook } from "../../db";
import {
  AppText,
  BookCover,
  Button,
  Chip,
  SegmentedControl,
  Skeleton,
  TagEditor,
  TextField,
  useFeedback,
} from "../../components";
import { useTheme } from "../../theme";
import { searchBookMetadata, lookupBookByIsbn } from "../../services/metadata";
import { setBookTagsFromNames } from "../../services/tagsService";
import { trackEvent } from "../../services/analyticsEvents";
import { successHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "AddEditBook">;

export function AddEditBookScreen({ navigation, route }: Props) {
  const bookId = route.params?.bookId;
  const prefill = route.params?.prefill;
  const isEdit = Boolean(bookId);
  const { colors, spacing, radii } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useFeedback();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);

  const [title, setTitle] = useState(prefill?.title ?? "");
  const [author, setAuthor] = useState(prefill?.author ?? "");
  const [totalPages, setTotalPages] = useState(
    prefill?.totalPages != null ? String(prefill.totalPages) : ""
  );
  const [isbn, setIsbn] = useState(prefill?.isbn ?? "");
  const [genre, setGenre] = useState(prefill?.genre ?? "");
  const [publisher, setPublisher] = useState(prefill?.publisher ?? "");
  const [publishedYear, setPublishedYear] = useState(
    prefill?.publishedYear != null ? String(prefill.publishedYear) : ""
  );
  const [description, setDescription] = useState(prefill?.description ?? "");
  const [coverUri, setCoverUri] = useState(prefill?.coverUri ?? "");
  const [status, setStatus] = useState<BookStatus>("want_to_read");
  const [format, setFormat] = useState<BookFormat>("physical");
  const [ownership, setOwnership] = useState<OwnershipType>("owned");
  const [rating, setRating] = useState("");
  const [tagNames, setTagNames] = useState<string[]>([]);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);

  const titleError = useMemo(() => {
    if (title.trim().length === 0) return "Title is required.";
    return null;
  }, [title]);

  const totalPagesNumber = useMemo(() => {
    if (!totalPages) return 0;
    const parsed = Number(totalPages);
    return parsed;
  }, [totalPages]);

  const totalPagesError = useMemo(() => {
    if (!totalPages) return null;
    if (!Number.isInteger(totalPagesNumber) || totalPagesNumber < 0) {
      return "Total pages must be a whole number.";
    }
    return null;
  }, [totalPages, totalPagesNumber]);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? "Edit book" : "Add book" });
  }, [isEdit, navigation]);

  useEffect(() => {
    if (!isEdit) return;
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const book = await getBookById(bookId!);
        if (!mounted) return;
        if (!book) {
          Alert.alert("Not found", "That book no longer exists.", [
            { text: "OK", onPress: () => navigation.goBack() },
          ]);
          return;
        }
        setTitle(book.title);
        setAuthor(book.author);
        setTotalPages(String(book.totalPages));
        setStatus(book.status);
        setFormat(book.format);
        setOwnership(book.ownership);
        setIsbn(book.isbn ?? "");
        setGenre(book.genre ?? "");
        setPublisher(book.publisher ?? "");
        setPublishedYear(book.publishedYear != null ? String(book.publishedYear) : "");
        setDescription(book.description ?? "");
        setCoverUri(book.coverUri ?? "");
        setRating(book.rating != null ? String(book.rating) : "");
        const tags = await getTagsForBook(book.id);
        if (mounted) setTagNames(tags.map((t) => t.name));
      } catch (e) {
        logger.error("[book] failed to load for edit", e);
        if (mounted) Alert.alert("Error", "Could not load this book.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [bookId, isEdit, navigation]);

  useEffect(() => {
    void getAllTags()
      .then((tags) => setTagSuggestions(tags.map((t) => t.name)))
      .catch(() => undefined);
  }, []);

  async function onLookupIsbn() {
    const value = isbn.trim();
    if (!value) {
      Alert.alert("ISBN required", "Enter an ISBN to look up metadata.");
      return;
    }
    setLookingUp(true);
    try {
      const { result, errors } = await lookupBookByIsbn(value);
      if (!result) {
        Alert.alert(
          "No match",
          errors[0] ??
            "No metadata found for that ISBN. You can still save the book manually."
        );
        return;
      }
      setTitle(result.title);
      if (result.authors.length) setAuthor(result.authors.join(", "));
      if (result.pageCount) setTotalPages(String(result.pageCount));
      if (result.publisher) setPublisher(result.publisher);
      if (result.publishedYear) setPublishedYear(String(result.publishedYear));
      if (result.description) setDescription(result.description);
      if (result.coverUrl) setCoverUri(result.coverUrl);
      if (result.subjects?.[0]) setGenre(result.subjects[0]);
      if (result.isbn) setIsbn(result.isbn);
      successHaptic();
      toast("Details filled from catalogue");
    } catch (e) {
      logger.error("[book] isbn lookup failed", e);
      Alert.alert(
        "Lookup unavailable",
        "Could not reach the metadata service. Check your connection or enter details manually."
      );
    } finally {
      setLookingUp(false);
    }
  }

  async function onSearchTitle() {
    const query = title.trim();
    if (!query) {
      Alert.alert("Title required", "Enter a title to search online catalogues.");
      return;
    }
    setLookingUp(true);
    try {
      const { results, errors } = await searchBookMetadata(query);
      if (results.length === 0) {
        Alert.alert(
          "No results",
          errors[0] ?? "No matches found. You can continue with manual entry."
        );
        return;
      }
      const top = results[0]!;
      Alert.alert(
        "Use this match?",
        `${top.title}${top.authors.length ? ` — ${top.authors.join(", ")}` : ""}`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Apply",
            onPress: () => {
              setTitle(top.title);
              if (top.authors.length) setAuthor(top.authors.join(", "));
              if (top.pageCount) setTotalPages(String(top.pageCount));
              if (top.publisher) setPublisher(top.publisher);
              if (top.publishedYear) setPublishedYear(String(top.publishedYear));
              if (top.description) setDescription(top.description);
              if (top.coverUrl) setCoverUri(top.coverUrl);
              if (top.isbn) setIsbn(top.isbn);
              if (top.subjects?.[0]) setGenre(top.subjects[0]);
            },
          },
        ]
      );
    } catch (e) {
      logger.error("[book] title search failed", e);
      Alert.alert("Search unavailable", "Could not search catalogues right now.");
    } finally {
      setLookingUp(false);
    }
  }

  async function onSave() {
    if (titleError) {
      Alert.alert("Missing title", titleError);
      return;
    }
    if (totalPagesError) {
      Alert.alert("Invalid total pages", totalPagesError);
      return;
    }

    const ratingValue = rating.trim() ? Number(rating) : null;
    if (ratingValue != null && (ratingValue < 0 || ratingValue > 5 || Number.isNaN(ratingValue))) {
      Alert.alert("Invalid rating", "Rating must be between 0 and 5.");
      return;
    }

    setSaving(true);
    try {
      const year = publishedYear.trim() ? Number(publishedYear) : null;
      const payload = {
        title: title.trim(),
        author: author.trim(),
        totalPages: totalPages ? totalPagesNumber : 0,
        status,
        format,
        ownership,
        isbn: isbn.trim() || null,
        genre: genre.trim() || null,
        publisher: publisher.trim() || null,
        publishedYear: year != null && Number.isFinite(year) ? year : null,
        description: description.trim() || null,
        coverUri: coverUri.trim() || null,
        rating: ratingValue,
      };

      let savedId = bookId;
      if (isEdit) {
        const result = await updateBook(bookId!, payload);
        if (!result) {
          Alert.alert("Not found", "That book no longer exists.");
          return;
        }
      } else {
        savedId = createId("book");
        await createBook({
          id: savedId,
          currentPage: 0,
          ...payload,
        });
        await trackEvent("book_added");
      }
      if (savedId) await setBookTagsFromNames(savedId, tagNames);
      successHaptic();
      toast(isEdit ? "Changes saved" : `Added “${title.trim()}”`);
      navigation.goBack();
    } catch (e) {
      logger.error("[book] save failed", e);
      Alert.alert("Error", "Could not save the book.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View
        style={[styles.loading, { backgroundColor: colors.paper, padding: spacing.lg, gap: spacing.md }]}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading book form"
      >
        <Skeleton width={120} height={180} radius={radii.sm} />
        <Skeleton height={48} radius={radii.md} />
        <Skeleton height={48} radius={radii.md} />
      </View>
    );
  }

  const numericKeyboard = Platform.select({ ios: "number-pad", android: "numeric" } as const);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.paper }}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing.md + 4,
          paddingBottom: insets.bottom + spacing.xl,
          gap: spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Live cover: the generated binding updates as the title is typed. */}
        <View style={[styles.preview, { gap: spacing.md }]}>
          <BookCover
            uri={coverUri.trim() || null}
            title={title.trim() || "Untitled"}
            author={author.trim()}
            size="lg"
            elevated
          />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="eyebrow" tone="subtle">
              {isEdit ? "Editing" : "New book"}
            </AppText>
            <AppText variant="headline" accessibilityRole="header" numberOfLines={3}>
              {title.trim() || "Untitled"}
            </AppText>
            <AppText variant="callout" tone="muted" numberOfLines={2}>
              {author.trim() || "Author"}
            </AppText>
          </View>
        </View>

        <Section title="The essentials">
          <TextField label="Title *" value={title} onChangeText={setTitle} error={titleError} autoCapitalize="sentences" />
          <TextField label="Author" value={author} onChangeText={setAuthor} autoCapitalize="words" />
          <TextField
            label="Total pages"
            value={totalPages}
            onChangeText={setTotalPages}
            error={totalPagesError}
            keyboardType={numericKeyboard}
          />
          <Button
            label="Fill from catalogues"
            variant="secondary"
            icon="search"
            loading={lookingUp}
            onPress={onSearchTitle}
            accessibilityHint="Searches online catalogues by title"
          />
        </Section>

        <Section title="ISBN">
          <TextField label="ISBN" value={isbn} onChangeText={setIsbn} autoCapitalize="characters" icon="barcode-outline" />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Button label="Look up" variant="secondary" icon="cloud-download-outline" loading={lookingUp} onPress={onLookupIsbn} />
            </View>
            {!isEdit ? (
              <View style={{ flex: 1 }}>
                <Button
                  label="Scan"
                  variant="secondary"
                  icon="scan-outline"
                  onPress={() => navigation.navigate("BarcodeScan")}
                />
              </View>
            ) : null}
          </View>
        </Section>

        <Section title="On your shelf">
          <AppText variant="label" tone="muted">Status</AppText>
          <View
            style={styles.row}
            accessibilityRole="radiogroup"
            accessibilityLabel={`Status, ${statusLabel(status)} selected`}
          >
            {BOOK_STATUSES.map((s) => (
              <Chip key={s} label={statusLabel(s)} accessibilityRole="radio" selected={status === s} onPress={() => setStatus(s)} />
            ))}
          </View>
          <AppText variant="label" tone="muted">Format</AppText>
          <SegmentedControl
            accessibilityLabel="Format"
            value={format}
            onChange={setFormat}
            segments={BOOK_FORMATS.map((f) => ({
              value: f,
              label: f === "ebook" ? "Ebook" : f[0]!.toUpperCase() + f.slice(1),
            }))}
          />
          <AppText variant="label" tone="muted">Ownership</AppText>
          <SegmentedControl
            accessibilityLabel="Ownership"
            value={ownership}
            onChange={setOwnership}
            segments={OWNERSHIP_TYPES.map((o) => ({ value: o, label: o[0]!.toUpperCase() + o.slice(1) }))}
          />
        </Section>

        <Section title="Details">
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <TextField label="Genre" value={genre} onChangeText={setGenre} />
            </View>
            <View style={{ width: 120 }}>
              <TextField
                label="Rating (0–5)"
                value={rating}
                onChangeText={setRating}
                keyboardType={Platform.select({ ios: "decimal-pad", android: "numeric" })}
              />
            </View>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <TextField label="Publisher" value={publisher} onChangeText={setPublisher} />
            </View>
            <View style={{ width: 120 }}>
              <TextField
                label="Year"
                accessibilityLabel="Published year"
                value={publishedYear}
                onChangeText={setPublishedYear}
                keyboardType={numericKeyboard}
              />
            </View>
          </View>
          <TextField
            label="Cover image URL"
            value={coverUri}
            onChangeText={setCoverUri}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            hint="Leave empty for a generated cloth cover."
          />
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            style={{ minHeight: 90, textAlignVertical: "top" }}
          />
        </Section>

        <Section title="Tags">
          <TagEditor value={tagNames} suggestions={tagSuggestions} onChange={setTagNames} />
        </Section>

        <Button
          label={saving ? "Saving…" : isEdit ? "Save changes" : "Add to library"}
          size="lg"
          icon={isEdit ? "checkmark" : "add"}
          loading={saving}
          onPress={onSave}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="eyebrow" tone="subtle" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  preview: { flexDirection: "row", alignItems: "flex-end" },
});
