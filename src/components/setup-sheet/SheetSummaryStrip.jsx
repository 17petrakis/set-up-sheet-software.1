import React from "react";
import { cn } from "@/lib/utils";

/**
 * Slim row of quick-reference chips shown at the top of a sheet.
 * Chips without a value are skipped, and the row scrolls sideways on phones
 * instead of wrapping, so it stays one thin line.
 */
export default function SheetSummaryStrip({ chips, className }) {
  const items = (chips || []).filter(
    (c) => c && c.value !== undefined && c.value !== null && String(c.value).trim() !== ""
  );
  if (items.length === 0) return null;

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-14 lg:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {items.map(({ icon: Icon, label, value, tone }, i) => (
        <div
          key={`${label}-${i}`}
          className={cn(
            "flex items-center gap-1.5 shrink-0 rounded-full border px-2.5 py-1",
            tone === "primary" ? "border-primary/30 bg-primary/5" : "border-border bg-card"
          )}
        >
          {Icon && (
            <Icon
              className={cn(
                "w-3 h-3 shrink-0",
                tone === "primary" ? "text-primary" : "text-muted-foreground"
              )}
            />
          )}
          {label && (
            <span className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground">
              {label}
            </span>
          )}
          <span className="text-[11px] font-bold text-foreground whitespace-nowrap">{value}</span>
        </div>
      ))}
    </div>
  );
}