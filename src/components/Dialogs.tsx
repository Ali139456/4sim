"use client";

// Styled replacements for window.confirm / alert / prompt. Call them from anywhere:
//   if (!(await confirmDialog({ title: "Delete Laura?", message: "…", tone: "danger", confirmLabel: "Delete" }))) return;
// <DialogHost /> (mounted once in the root layout) renders them one at a time, accessibly.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { create } from "zustand";
import {
  AlertTriangle,
  CircleCheck,
  Info,
  LogOut,
  PencilLine,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "./ui";

export type DialogTone = "danger" | "warn" | "info" | "ok";
type Icon = "delete" | "warn" | "info" | "ok" | "signout" | "edit";

interface Base {
  title: string;
  message?: ReactNode;
  tone?: DialogTone;
  icon?: Icon;
  confirmLabel?: string;
  cancelLabel?: string;
}
export interface PromptOptions extends Base {
  label?: string;
  placeholder?: string;
  initial?: string;
  multiline?: boolean;
  /** Minimum characters before the confirm button is enabled (e.g. a required reason). */
  minLength?: number;
}

type Req =
  | (Base & { id: number; kind: "confirm"; resolve: (v: boolean) => void })
  | (Base & { id: number; kind: "alert"; resolve: () => void })
  | (PromptOptions & {
      id: number;
      kind: "prompt";
      resolve: (v: string | null) => void;
    });

const useDialogs = create<{ queue: Req[] }>(() => ({ queue: [] }));
let seq = 0;
const push = (r: Req) =>
  useDialogs.setState((s) => ({ queue: [...s.queue, r] }));
const pop = (id: number) =>
  useDialogs.setState((s) => ({ queue: s.queue.filter((r) => r.id !== id) }));

/** Ask a yes/no question. Resolves true when confirmed. */
export const confirmDialog = (o: Base) =>
  new Promise<boolean>((resolve) =>
    push({ ...o, id: ++seq, kind: "confirm", resolve }),
  );
/** Tell the user something. Resolves when dismissed. */
export const alertDialog = (o: Base) =>
  new Promise<void>((resolve) =>
    push({ tone: "info", ...o, id: ++seq, kind: "alert", resolve }),
  );
/** Ask for a line of text. Resolves with the text, or null when cancelled. */
export const promptDialog = (o: PromptOptions) =>
  new Promise<string | null>((resolve) =>
    push({ ...o, id: ++seq, kind: "prompt", resolve }),
  );

const TONE: Record<DialogTone, { ring: string; bg: string; fg: string }> = {
  danger: {
    ring: "var(--danger)",
    bg: "color-mix(in srgb, var(--danger) 12%, transparent)",
    fg: "var(--danger)",
  },
  warn: {
    ring: "var(--warn)",
    bg: "color-mix(in srgb, var(--warn) 14%, transparent)",
    fg: "var(--warn)",
  },
  info: {
    ring: "var(--brand)",
    bg: "color-mix(in srgb, var(--brand) 12%, transparent)",
    fg: "var(--brand)",
  },
  ok: {
    ring: "var(--ok)",
    bg: "color-mix(in srgb, var(--ok) 13%, transparent)",
    fg: "var(--ok)",
  },
};
const ICON: Record<Icon, LucideIcon> = {
  delete: Trash2,
  warn: AlertTriangle,
  info: Info,
  ok: CircleCheck,
  signout: LogOut,
  edit: PencilLine,
};

export function DialogHost() {
  const req = useDialogs((s) => s.queue[0]);
  if (!req) return null;
  return <Dialog key={req.id} req={req} />;
}

function Dialog({ req }: { req: Req }) {
  const t = useT();
  const titleId = useId();
  const msgId = useId();
  const [text, setText] = useState(
    req.kind === "prompt" ? (req.initial ?? "") : "",
  );
  const [closing, setClosing] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const firstFocus = useRef<HTMLElement | null>(null);
  const tone = req.tone ?? (req.kind === "prompt" ? "info" : "warn");
  const Icon =
    ICON[
      req.icon ??
        (tone === "danger"
          ? "delete"
          : tone === "warn"
            ? "warn"
            : tone === "ok"
              ? "ok"
              : req.kind === "prompt"
                ? "edit"
                : "info")
    ];
  const min = req.kind === "prompt" ? (req.minLength ?? 0) : 0;
  const tooShort = req.kind === "prompt" && text.trim().length < min;

  const close = (ok: boolean) => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      if (req.kind === "confirm") req.resolve(ok);
      else if (req.kind === "alert") req.resolve();
      else req.resolve(ok ? text.trim() : null);
      pop(req.id);
    }, 120);
  };

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    firstFocus.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(false);
      }
      // Keep Tab inside the dialog.
      if (e.key === "Tab" && panel.current) {
        const els = [
          ...panel.current.querySelectorAll<HTMLElement>(
            "button, input, textarea",
          ),
        ].filter((x) => !x.hasAttribute("disabled"));
        if (!els.length) return;
        const [a, z] = [els[0], els[els.length - 1]];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const c = TONE[tone];
  const confirmLabel =
    req.confirmLabel ??
    (req.kind === "alert"
      ? t("OK")
      : req.kind === "prompt"
        ? t("Save")
        : t("Confirm"));
  const inputClass =
    "mt-3 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-[14px] outline-none focus:border-brand focus:shadow-[0_0_0_3px_var(--brand-soft)]";

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]",
        closing ? "dialog-fade-out" : "dialog-fade-in",
      )}
      onMouseDown={(e) =>
        e.target === e.currentTarget && req.kind !== "alert" && close(false)
      }
    >
      <div
        ref={panel}
        role={
          req.kind === "confirm" && tone === "danger" ? "alertdialog" : "dialog"
        }
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={req.message ? msgId : undefined}
        className={cn(
          "relative w-full max-w-[430px] overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl",
          closing ? "dialog-pop-out" : "dialog-pop-in",
        )}
      >
        <div
          className="h-1 w-full"
          style={{
            background: `linear-gradient(90deg, ${c.ring}, color-mix(in srgb, ${c.ring} 35%, transparent))`,
          }}
        />
        <form
          className="p-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!tooShort) close(true);
          }}
        >
          <div className="flex items-start gap-4">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{ background: c.bg, color: c.fg }}
            >
              <Icon size={20} />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <h2
                id={titleId}
                className="text-[16.5px] leading-snug font-semibold tracking-tight"
              >
                {req.title}
              </h2>
              {req.message && (
                <div
                  id={msgId}
                  className="mt-1.5 text-[13.5px] leading-relaxed whitespace-pre-line text-ink-2"
                >
                  {req.message}
                </div>
              )}
            </div>
          </div>
          {req.kind === "prompt" && (
            <div className="mt-1 pl-[60px]">
              {req.label && (
                <label className="mt-3 block text-[12.5px] font-medium text-ink-2">
                  {req.label}
                </label>
              )}
              {req.multiline ? (
                <textarea
                  ref={(el) => {
                    firstFocus.current = el;
                  }}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={req.placeholder}
                  aria-label={req.label ?? req.title}
                  rows={3}
                  className={cn(inputClass, "py-2")}
                />
              ) : (
                <input
                  ref={(el) => {
                    firstFocus.current = el;
                  }}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={req.placeholder}
                  aria-label={req.label ?? req.title}
                  className={cn(inputClass, "h-10")}
                />
              )}
              {min > 0 && (
                <p
                  className={cn(
                    "mt-1.5 text-[11.5px]",
                    tooShort ? "text-muted" : "text-ok",
                  )}
                >
                  {tooShort
                    ? t("At least {n} characters ({m} so far).", {
                        n: min,
                        m: text.trim().length,
                      })
                    : t("Looks good.")}
                </p>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {req.kind !== "alert" && (
              <button
                type="button"
                ref={(el) => {
                  // For destructive actions the safe choice gets the focus.
                  if (tone === "danger" && req.kind === "confirm")
                    firstFocus.current = el;
                }}
                onClick={() => close(false)}
                className="h-10 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-medium text-ink shadow-sm transition-colors hover:bg-subtle"
              >
                {req.cancelLabel ?? t("Cancel")}
              </button>
            )}
            <button
              type="submit"
              disabled={tooShort}
              ref={(el) => {
                if (
                  !(tone === "danger" && req.kind === "confirm") &&
                  req.kind !== "prompt"
                )
                  firstFocus.current = el;
              }}
              className={cn(
                "h-10 rounded-xl px-4 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
                tone === "danger" ? "bg-danger" : "btn-primary",
              )}
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
