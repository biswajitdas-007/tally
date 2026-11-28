import { formatINR, cn } from "@/lib/utils";

const LABELS = {
  /** A ledger row: your position in it. */
  ledger: { owed: "you're owed", owe: "you owe", settled: "all settled" },
  /** A person row: what's between you and them. */
  person: { owed: "owes you", owe: "you owe", settled: "settled" },
} as const;

/**
 * Where you stand, for the right edge of a row: "you're owed ₹X" (or "owes
 * you ₹X" on a person), "you owe ₹X", or a settled pill.
 */
export function NetFigure({
  net,
  settled,
  perspective = "ledger",
}: Readonly<{ net: number; settled: boolean; perspective?: keyof typeof LABELS }>) {
  const labels = LABELS[perspective];
  if (settled) {
    return (
      <span className="shrink-0 rounded-full bg-surface-inset px-2.5 py-1.5 text-xs font-bold text-text-2">
        {labels.settled}
      </span>
    );
  }
  const owed = net > 0;
  return (
    <span className="shrink-0 text-right">
      <span className="block text-xs text-text-2">{owed ? labels.owed : labels.owe}</span>
      <span className={cn("block text-base font-bold tnum", owed ? "text-positive" : "text-negative")}>
        {formatINR(Math.abs(net))}
      </span>
    </span>
  );
}
