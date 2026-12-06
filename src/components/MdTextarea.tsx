"use client";

import { useState, type TextareaHTMLAttributes } from "react";
import { Markdown } from "@/components/Markdown";
import { Textarea, cn } from "@/components/ui";

/** Text area with a Write / Preview toggle that shows the formatted (Markdown) text (T2). */
export function MdTextarea({ value, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className={className}>
      <div role="tablist" aria-label="Text view" className="mb-1 flex gap-1 text-[11.5px]">
        {(["Write", "Preview"] as const).map((m) => {
          const on = (m === "Preview") === preview;
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setPreview(m === "Preview")}
              className={cn("rounded-md px-2 py-0.5", on ? "bg-subtle font-medium text-ink" : "text-muted hover:text-ink")}
            >
              {m}
            </button>
          );
        })}
        <span className="ml-auto self-center text-muted">**bold**, - lists, | tables |</span>
      </div>
      {preview ? (
        <div className="min-h-[5rem] rounded-xl border border-line bg-subtle/40 px-3 py-2 text-[14px] leading-relaxed">
          {value.trim() ? <Markdown text={value} /> : <span className="text-muted">Nothing to preview yet.</span>}
        </div>
      ) : (
        <Textarea value={value} {...rest} />
      )}
    </div>
  );
}
