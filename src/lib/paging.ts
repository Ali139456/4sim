// Page through a long list on the client: which items to show, how many pages, and the page clamped
// into range (a filter can shrink the list while you're on page 4).

export interface PageSlice<T> {
  items: T[];
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
}

export function pageSlice<T>(
  list: T[],
  page: number,
  perPage: number,
): PageSlice<T> {
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (p - 1) * perPage;
  const items = list.slice(start, start + perPage);
  return {
    items,
    page: p,
    pages,
    from: total ? start + 1 : 0,
    to: start + items.length,
    total,
  };
}

/** Page numbers to show as buttons, with null for a gap: 1 … 4 5 6 … 12. */
export function pageButtons(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, page - 1, page, page + 1]);
  const out: (number | null)[] = [];
  for (let i = 1; i <= pages; i++) {
    if (keep.has(i)) out.push(i);
    else if (out[out.length - 1] !== null) out.push(null);
  }
  return out;
}

/** Number of columns in a CSS grid, from its computed grid-template-columns ("200px 200px 200px" → 3). */
export function columnCount(template: string): number {
  if (!template || template === "none") return 0;
  return template.trim().split(/\s+/).length;
}

/** Items per page for a card grid: whole rows only, so the last row on a page is never half empty. */
export const perPageForGrid = (columns: number, rows: number) =>
  Math.max(1, columns) * Math.max(1, rows);
