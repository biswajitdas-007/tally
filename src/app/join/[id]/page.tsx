"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, PartyPopper, Link as LinkIcon, UserPlus } from "lucide-react";
import { GroupIcon } from "@/components/ui/group-icon";
import { JoinLayout, JoinTile } from "@/components/features/join/join-layout";
import { GoogleSignInButton } from "@/components/app/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useStore } from "@/store/useStore";
import { fetchInvite, acceptInvite, type InviteInfo } from "@/lib/api";

/** Why an accepted invite didn't take the user anywhere, or null if it worked. */
function refusal(res: { self?: boolean } | null): string | null {
  if (!res) return "This invite link isn't valid any more";
  return res.self ? "That's your own invite link" : null;
}

/** The invite behind this link, or its loading / not-found state. */
function useInvite(id: string): InviteInfo | "loading" | "notfound" {
  const [info, setInfo] = useState<InviteInfo | "loading" | "notfound">("loading");
  useEffect(() => {
    let active = true;
    fetchInvite(id).then((d) => active && setInfo(d ?? "notfound"));
    return () => {
      active = false;
    };
  }, [id]);
  return info;
}

/** Accepts the invite exactly once (even under StrictMode) as soon as `canJoin`, then routes into the app. */
function useAutoJoin(id: string, canJoin: boolean): "idle" | "done" {
  const router = useRouter();
  const { toast } = useToast();
  const refetch = useStore((s) => s.refetch);
  const [phase, setPhase] = useState<"idle" | "done">("idle");
  const started = useRef(false);

  useEffect(() => {
    if (!canJoin || started.current) return;
    started.current = true;
    (async () => {
      const res = await acceptInvite(id);
      const refused = refusal(res);
      if (refused) {
        toast({ message: refused, tone: "info" });
        router.replace("/");
        return;
      }
      await refetch();
      setPhase("done");
      const groupId = res?.groupId;
      toast({ message: groupId ? "You've joined the group" : "You're in 🎉" });
      setTimeout(() => router.replace(groupId ? `/groups/${groupId}` : "/"), 700);
    })();
  }, [canJoin, id, refetch, router, toast]);

  return phase;
}

/** The invite itself: who asked you, to what, and the one button that joins. */
function InviteDetails({ info }: Readonly<{ info: InviteInfo }>) {
  return (
    <>
      <JoinTile>
        {info.groupIcon ? (
          <GroupIcon icon={info.groupIcon} className="size-11" />
        ) : (
          <UserPlus className="size-11" strokeWidth={1.7} />
        )}
      </JoinTile>
      <div className="flex flex-col gap-2.5">
        <h1 className="text-[2rem] leading-[1.12] font-semibold tracking-[-0.035em] text-balance">
          <span className="text-brand">{info.inviterName}</span> invited you
          <br />
          to {info.groupName ?? "Tally"}
        </h1>
        <p className="text-base text-text-2">Split expenses and settle up over UPI.</p>
      </div>
    </>
  );
}

function InviteAction() {
  return (
    <>
      <GoogleSignInButton fullWidth className="h-[58px] text-base font-bold">
        Continue with Google to join
      </GoogleSignInButton>
      <p className="text-center text-[0.8125rem] text-text-2">Secure sign-in with Google — we never see your password.</p>
    </>
  );
}

/** Signed in and accepting: a spinner, then a moment of celebration before we move on. */
function Joining({ done }: Readonly<{ done: boolean }>) {
  return (
    <>
      <JoinTile>
        {done ? <PartyPopper className="size-11" strokeWidth={1.7} /> : <Loader2 className="size-10 animate-spin" />}
      </JoinTile>
      <p role="status" className="text-lg font-semibold text-text">
        {done ? "You're in! Taking you there…" : "Joining…"}
      </p>
    </>
  );
}

export default function JoinPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const currentUserId = useStore((s) => s.currentUserId);
  const dataReady = useStore((s) => s.dataReady);

  const info = useInvite(id);

  // Join automatically once the invite is valid and the signed-in user's data is loaded.
  const canJoin = info !== "loading" && info !== "notfound" && !!currentUserId && dataReady;
  const phase = useAutoJoin(id, canJoin);
  const joining = canJoin || phase === "done";

  if (info === "loading") {
    return (
      <JoinLayout>
        <p role="status" className="flex items-center gap-2 text-sm text-text-2">
          <Loader2 className="size-5 animate-spin" aria-hidden /> Loading invite…
        </p>
      </JoinLayout>
    );
  }

  if (info === "notfound") {
    return (
      <JoinLayout
        action={
          <Button size="lg" fullWidth onClick={() => router.replace("/")} className="h-[58px] rounded-full text-base font-bold">
            Go to Tally
          </Button>
        }
      >
        <JoinTile className="bg-surface-inset text-text-2 shadow-none">
          <LinkIcon className="size-10" strokeWidth={1.7} />
        </JoinTile>
        <div className="flex flex-col gap-2.5">
          <h1 className="text-[2rem] leading-[1.12] font-semibold tracking-[-0.035em]">Invite not found</h1>
          <p className="text-base text-text-2">This invite may have expired or already been used.</p>
        </div>
      </JoinLayout>
    );
  }

  return (
    <JoinLayout action={joining ? undefined : <InviteAction />}>
      {joining ? <Joining done={phase === "done"} /> : <InviteDetails info={info} />}
    </JoinLayout>
  );
}
