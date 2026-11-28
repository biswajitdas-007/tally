"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A search box: magnifier, input and a clear button once there's a query.
 * `label` names it for screen readers and doubles as the placeholder.
 */
export function SearchField({
  value,
  onChange,
  label,
  className,
}: Readonly<{ value: string; onChange: (value: string) => void; label: string; className?: string }>) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div role="search" className={cn("relative", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-text-2"
        strokeWidth={2}
      />
      <Input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        // Hide the browser's own clear control; ours is a proper button.
        className="rounded-[16px] border-transparent pr-12 pl-10 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-[color-mix(in_srgb,var(--ring)_28%,transparent)] [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full"
        >
          <X className="size-4" strokeWidth={2} aria-hidden />
        </Button>
      )}
    </div>
  );
}
