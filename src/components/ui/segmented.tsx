"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

/**
 * Single-choice segmented control (filters, theme, split method), built on the
 * shadcn ToggleGroup. One option is always selected: pressing the active one
 * again keeps it rather than clearing the choice.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  pill = false,
  "aria-label": ariaLabel,
}: Readonly<{
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
  /** Fully rounded track and options (the v1 filter look). */
  pill?: boolean;
  "aria-label"?: string;
}>) {
  return (
    <ToggleGroup
      variant="segment"
      value={[value]}
      onValueChange={(next) => {
        const picked = next[0] as T | undefined;
        if (picked !== undefined && picked !== value) onChange(picked);
      }}
      aria-label={ariaLabel}
      className={cn("inline-flex gap-0.5 rounded-[14px] bg-surface-inset p-0.5", pill && "rounded-full p-1", className)}
    >
      {options.map((opt) => (
        <ToggleGroupItem
          key={opt.value}
          value={opt.value}
          className={cn("flex-1 text-[0.8125rem]", pill && "rounded-full font-bold")}
        >
          {opt.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
