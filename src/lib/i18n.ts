"use client";

import { useStore } from "./store";
import { makeT, type T } from "./i18n-core";

export * from "./i18n-core";

export function useT(): T {
  const lang = useStore((s) => s.lang);
  return makeT(lang);
}
