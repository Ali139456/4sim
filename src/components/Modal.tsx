"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/components/ui";
import { useT } from "@/lib/i18n";

/** Accessible dialog: labelled, traps initial focus, closes on Escape and backdrop click. */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const id = useId();
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className={cn("flex max-h-[90dvh] w-full flex-col rounded-2xl border border-line bg-surface shadow-xl outline-none", wide ? "max-w-3xl" : "max-w-md")}
      >
        <div className="flex items-start gap-3 border-b border-line px-5 py-3.5">
          <h2 id={id} className="min-w-0 flex-1 text-[16px] font-semibold tracking-tight">
            {title}
          </h2>
          <button onClick={onClose} aria-label={t("Close")} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle">
            <X size={17} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}
