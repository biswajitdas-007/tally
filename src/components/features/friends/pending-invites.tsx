"use client";

import { useId, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { resendInviteApi } from "@/lib/api";
import { resendOutcome, type ResendOutcome } from "@/lib/invites";
import { formatDate } from "@/lib/utils";
import type { PendingInvite } from "@/lib/types";

/** Resends one invite and says how it went. Never throws. */
async function resend(id: string): Promise<ResendOutcome> {
  try {
    return await resendOutcome(await resendInviteApi(id));
  } catch {
    return { message: "Something went wrong", tone: "error" };
  }
}

/** Invites you've sent that haven't been accepted, each with Resend. */
export function PendingInvites({ invites }: Readonly<{ invites: PendingInvite[] }>) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const headingId = useId();

  async function onResend(id: string) {
    setBusyId(id);
    toast(await resend(id));
    setBusyId(null);
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5 rounded-[22px] bg-surface-2 p-4">
      <h2 id={headingId} className="text-base font-bold text-text">
        Pending invites
      </h2>
      {/* role="list": Safari drops list semantics once list-style is none. */}
      <ul role="list" className="flex flex-col gap-2.5">
        {invites.map((inv) => (
          <li key={inv.id} className="flex items-center gap-3">
            <span aria-hidden className="flex size-[38px] shrink-0 items-center justify-center rounded-[12px] bg-surface">
              <Mail className="size-[18px] text-violet-on-soft" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-text">{inv.email}</span>
              <span className="block text-xs text-text-2">Sent on {formatDate(inv.createdAt)}</span>
            </span>
            <Button
              size="sm"
              variant="secondary"
              loading={busyId === inv.id}
              disabled={busyId !== null}
              aria-label={`Resend invite to ${inv.email}`}
              onClick={() => void onResend(inv.id)}
              className="h-10 rounded-full border-0 px-3.5 font-bold text-violet-on-soft shadow-none hover:text-violet-on-soft"
            >
              Resend
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
