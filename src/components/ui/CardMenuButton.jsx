import React from "react";
import { MoreVertical } from "lucide-react";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// A tap-friendly "…" button that opens a card's actions, so nothing relies on
// a long press (which selects text on phones).
export default function CardMenuButton({ children, className }) {
  return (
    <div
      className={cn("absolute top-2 right-2 z-20", className)}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="Actions"
            aria-label="Actions"
            className="flex items-center justify-center h-9 w-9 rounded-lg bg-card/90 border border-border text-muted-foreground hover:text-foreground hover:bg-muted shadow-sm backdrop-blur transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}