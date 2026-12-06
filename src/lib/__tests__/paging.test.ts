import { describe, expect, it } from "vitest";
import { columnCount, pageButtons, pageSlice, perPageForGrid } from "../paging";

const list = Array.from({ length: 14 }, (_, i) => i + 1);

describe("pageSlice", () => {
  it("shows 6 per page with a running count", () => {
    expect(pageSlice(list, 1, 6)).toMatchObject({
      items: [1, 2, 3, 4, 5, 6],
      page: 1,
      pages: 3,
      from: 1,
      to: 6,
      total: 14,
    });
    expect(pageSlice(list, 3, 6)).toMatchObject({
      items: [13, 14],
      from: 13,
      to: 14,
    });
  });

  it("keeps the page in range when the list shrinks or is empty", () => {
    expect(pageSlice(list.slice(0, 4), 3, 6).page).toBe(1);
    expect(pageSlice(list, 0, 6).page).toBe(1);
    expect(pageSlice([], 2, 6)).toMatchObject({
      items: [],
      page: 1,
      pages: 1,
      from: 0,
      to: 0,
    });
  });
});

describe("pageButtons", () => {
  it("lists every page when there are few", () => {
    expect(pageButtons(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });
  it("collapses long ranges around the current page", () => {
    expect(pageButtons(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
    expect(pageButtons(1, 12)).toEqual([1, 2, null, 12]);
  });
});

describe("whole rows per page", () => {
  it("reads the column count of a grid", () => {
    expect(columnCount("200px 200px 200px 200px 200px")).toBe(5);
    expect(columnCount("none")).toBe(0);
  });
  it("fills every row: 5 columns × 3 rows = 15, so 27 characters end on full rows", () => {
    expect(perPageForGrid(5, 3)).toBe(15);
    const first = pageSlice(Array.from({ length: 27 }), 1, 15);
    expect(first.items.length % 5).toBe(0);
  });
});
