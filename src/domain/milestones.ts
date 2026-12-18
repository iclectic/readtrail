import type { Book } from "./types";
import { progressPercent } from "./progress";

export type MilestoneKind = "started" | "quarter" | "half" | "threeQuarters" | "finished";

export type Milestone = {
  kind: MilestoneKind;
  /** Short headline, e.g. "Halfway there". */
  title: string;
  /** Percent through the book after the update (100 when finished). */
  percent: number;
};

const THRESHOLDS: { at: number; kind: MilestoneKind; title: string }[] = [
  { at: 75, kind: "threeQuarters", title: "Three quarters read" },
  { at: 50, kind: "half", title: "Halfway there" },
  { at: 25, kind: "quarter", title: "A quarter of the way" },
];

/**
 * The milestone a progress update just crossed, if any. Only forward
 * crossings count, and only the highest one, so a single big jump from 10%
 * to 80% celebrates once ("Three quarters read"), not three times.
 *
 * Pure so it can be unit-tested and reused by any screen that records progress.
 */
export function milestoneCrossed(
  before: Pick<Book, "currentPage" | "totalPages" | "status">,
  after: Pick<Book, "currentPage" | "totalPages" | "status">
): Milestone | null {
  if (after.status === "finished" && before.status !== "finished") {
    return { kind: "finished", title: "Finished", percent: 100 };
  }
  const prev = progressPercent(before.currentPage, before.totalPages);
  const next = progressPercent(after.currentPage, after.totalPages);
  if (prev == null || next == null || next <= prev) {
    if (before.currentPage === 0 && after.currentPage > 0) {
      return { kind: "started", title: "First pages logged", percent: next ?? 0 };
    }
    return null;
  }
  for (const t of THRESHOLDS) {
    if (prev < t.at && next >= t.at && next < 100) {
      return { kind: t.kind, title: t.title, percent: next };
    }
  }
  if (prev === 0 && next > 0) {
    return { kind: "started", title: "First pages logged", percent: next };
  }
  return null;
}
