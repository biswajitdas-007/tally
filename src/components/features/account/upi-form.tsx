"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/store/useStore";
import { canSaveUpi, isInvalidUpi } from "@/lib/upi";

/**
 * The UPI field's draft. Until you type it shows the saved value, so a value
 * that syncs in from elsewhere shows up, and saving goes back to that. A bad
 * ID is only flagged once you've left the field or pressed Enter, never
 * mid-typing ("name@" isn't valid yet).
 */
function useUpiDraft(saved: string) {
  const [draft, setDraft] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const text = draft ?? saved;
  return {
    text,
    canSave: canSaveUpi(text, saved),
    invalid: checked && isInvalidUpi(text),
    edit(next: string) {
      setDraft(next);
      setChecked(false);
    },
    check() {
      setChecked(true);
    },
    reset() {
      setDraft(null);
      setChecked(false);
    },
  };
}

/** Always mounted, so the error is spoken when it appears while focus stays in the field. */
function UpiError({ id, show }: Readonly<{ id: string; show: boolean }>) {
  return (
    <div aria-live="polite">
      {show && (
        <p id={id} className="px-0.5 text-[0.8125rem] font-semibold text-negative">
          That doesn&apos;t look like a UPI ID. It should be like name@bank.
        </p>
      )}
    </div>
  );
}

/** Edit your UPI ID. The input never remounts, so saving keeps focus in it. */
export function UpiForm({ saved }: Readonly<{ saved: string }>) {
  const updateProfile = useStore((s) => s.updateProfile);
  const { toast } = useToast();
  const upi = useUpiDraft(saved);
  const headingId = useId();
  const hintId = useId();
  const errorId = useId();

  function save(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!upi.canSave) return;
    const value = upi.text.trim();
    updateProfile({ upiId: value });
    upi.reset();
    toast({ message: value ? "UPI ID saved" : "UPI ID removed" });
  }

  // A disabled Save means Enter won't submit the form, so check here to say why.
  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) upi.check();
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
          aria-describedby={upi.invalid ? `${hintId} ${errorId}` : hintId}
          aria-invalid={upi.invalid || undefined}
          value={upi.text}
          onChange={(e) => upi.edit(e.target.value)}
          onBlur={upi.check}
          onKeyDown={onKeyDown}
          placeholder="yourname@okhdfcbank"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          // text-3 border: the field's edge stays ≥3:1 against the tinted panel.
          className="h-[46px] min-w-0 border-[1.5px] border-text-3 bg-surface font-bold focus:border-violet aria-invalid:border-negative"
        />
        <Button type="submit" disabled={!upi.canSave} className="h-[46px] shrink-0 bg-violet px-[18px] font-bold text-on-tile shadow-none hover:bg-violet/90">
          Save
        </Button>
      </form>
      <UpiError id={errorId} show={upi.invalid} />
    </section>
  );
}
