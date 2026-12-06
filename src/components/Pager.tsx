"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageButtons, pageSlice } from "@/lib/paging";
import { useT } from "@/lib/i18n";
import { cn } from "@/components/ui";

/**
 * Show a list a page at a time. Goes back to page 1 when `resetKey` changes (search text, filter)
 * and keeps the page in range when the list shrinks.
 */
export function usePaged<T>(list: T[], perPage: number, resetKey = "") {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [resetKey]);
  const slice = pageSlice(list, page, perPage);
  return { ...slice, setPage };
}

export function Pager({
  page,
  pages,
  from,
  to,
  total,
  onPage,
  className,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  onPage: (p: number) => void;
  className?: string;
}) {
  const t = useT();
  if (pages <= 1) return null;
  const go = (p: number) => {
    onPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const base =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
  const btn = cn(base, "border-line bg-surface text-ink-2 hover:bg-subtle");
  const active = cn(base, "border-brand bg-brand text-white");
  return (
    <nav
      aria-label={t("Pages")}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className ?? "mt-6",
      )}
    >
      <p className="text-sm text-muted">
        {t("Showing {from}–{to} of {total}", { from, to, total })}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className={btn}
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          aria-label={t("Previous page")}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pageButtons(page, pages).map((p, i) =>
          p === null ? (
            <span key={`gap-${i}`} className="px-1 text-muted">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className={p === page ? active : btn}
              aria-current={p === page ? "page" : undefined}
              aria-label={t("Page {n}", { n: p })}
              onClick={() => go(p)}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          className={btn}
          onClick={() => go(page + 1)}
          disabled={page >= pages}
          aria-label={t("Next page")}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
