import { milestoneCrossed } from "../../src/domain/milestones";

const book = (currentPage: number, status: "reading" | "finished" | "want_to_read" = "reading") => ({
  currentPage,
  totalPages: 400,
  status,
});

describe("milestoneCrossed", () => {
  it("celebrates crossing halfway", () => {
    expect(milestoneCrossed(book(180), book(210))?.kind).toBe("half");
  });

  it("celebrates only the highest threshold on a big jump", () => {
    expect(milestoneCrossed(book(40), book(320))?.kind).toBe("threeQuarters");
  });

  it("does not celebrate moving backwards or standing still", () => {
    expect(milestoneCrossed(book(220), book(150))).toBeNull();
    expect(milestoneCrossed(book(220), book(220))).toBeNull();
  });

  it("does not celebrate within a band", () => {
    expect(milestoneCrossed(book(120), book(160))).toBeNull();
  });

  it("celebrates finishing over any percentage milestone", () => {
    const m = milestoneCrossed(book(390), book(400, "finished"));
    expect(m).toEqual({ kind: "finished", title: "Finished", percent: 100 });
  });

  it("marks the first pages of a new book", () => {
    expect(milestoneCrossed(book(0, "want_to_read"), book(12))?.kind).toBe("started");
  });

  it("handles books without a page count", () => {
    const noTotal = { currentPage: 0, totalPages: 0, status: "want_to_read" as const };
    expect(milestoneCrossed(noTotal, { ...noTotal, currentPage: 30, status: "reading" })?.kind).toBe(
      "started"
    );
    expect(
      milestoneCrossed({ ...noTotal, currentPage: 30 }, { ...noTotal, currentPage: 60 })
    ).toBeNull();
  });
});
