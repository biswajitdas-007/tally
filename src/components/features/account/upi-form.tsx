"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/store/useStore";
import { canSaveUpi, isValidVpa } from "@/lib/upi";

/**
 * Edit your UPI ID. Until you type, the field shows the saved value, so a
 * value that syncs in from elsewhere shows up; saving goes back to that, and
 * the input stays put (and keeps focus).
 */
export function UpiForm({ saved }: Readonly<{ saved: string }>) {
  const updateProfile = useStore((s) => s.updateProfile);
  const { toast } = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  // Only flag a bad ID once they've left the field or tried to save, not mid-typing ("name@" isn't valid yet).
  const [checked, setChecked] = useState(false);
  const headingId = useId();
  const hintId = useId();
  const errorId = useId();
  const text = draft ?? saved;
  const value = text.trim();
  const canSave = canSaveUpi(text, saved);
  const invalid = checked && value !== "" && !isValidVpa(value);

  function save(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSave) return;
    updateProfile({ upiId: value });
    setDraft(null);
    setChecked(false);
    toast({ message: value ? "UPI ID saved" : "UPI ID removed" });
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5 rounded-[22px] bg-violet-soft p-4">
      <div>
        <h2 id={headingId} className="text-base font-bold text-text">
          Your UPI ID
        </h2>
        <p id={hintId} className="mt-0.5 text-[0.8125rem] text-text-2">
          Friends use this to pay you back instantly.
        </p>
      </div>
      <form onSubmit={save} className="flex gap-2">
        <Input
          aria-labelledby={headingId}
          aria-describedby={invalid ? `${hintId} ${errorId}` : hintId}
          aria-invalid={invalid || undefined}
          value={text}
          onChange={(e) => {
            setDraft(e.target.value);
            setChecked(false);
          }}
          onBlur={() => setChecked(true)}
          // A disabled Save means Enter won't submit the form, so check here to say why.
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && setChecked(true)}
          placeholder="yourname@okhdfcbank"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          // text-3 border: the field's edge stays ≥3:1 against the tinted panel.
          className="h-[46px] min-w-0 border-[1.5px] border-text-3 bg-surface font-bold focus:border-violet aria-invalid:border-negative"
        />
        <Button type="submit" disabled={!canSave} className="h-[46px] shrink-0 bg-violet px-[18px] font-bold text-on-tile shadow-none hover:bg-violet/90">
          Save
        </Button>
      </form>
      {/* Always mounted, so the error is spoken when it appears while focus stays in the field. */}
      <div aria-live="polite">
        {invalid && (
          <p id={errorId} className="px-0.5 text-[0.8125rem] font-semibold text-negative">
            That doesn&apos;t look like a UPI ID. It should be like name@bank.
          </p>
        )}
      </div>
    </section>
  );
}
