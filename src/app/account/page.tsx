"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, ChevronRight, Contact, Download, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { DeleteAccountDialog } from "@/components/features/delete-account-dialog";
import { ProfileCard } from "@/components/features/account/profile-card";
import { RowIcon, SettingsAction, SettingsRow, SettingsSection } from "@/components/features/account/settings-list";
import { UpiForm } from "@/components/features/account/upi-form";
import { useMe, useStore, useMyId } from "@/store/useStore";
import { useAuth } from "@/hooks/use-auth";
import { usePush } from "@/hooks/use-push";
import { useTheme, type ThemeChoice } from "@/components/theme-provider";
import { buildExport, downloadJson, exportFilename } from "@/lib/export";

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function FriendsLink({ count }: Readonly<{ count: number }>) {
  return (
    <Link
      href="/friends"
      className="flex items-center gap-3 rounded-[20px] border-[1.5px] border-border p-3.5 text-text transition-colors hover:bg-surface-2"
    >
      <span aria-hidden className="flex size-[42px] shrink-0 items-center justify-center rounded-[14px] bg-sky-soft text-sky-on-soft">
        <Contact className="size-5" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-bold">Friends</span>
        <span className="block text-[0.8125rem] text-text-2">
          {count} {count === 1 ? "person" : "people"} you split with
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-text-2" strokeWidth={1.8} aria-hidden />
    </Link>
  );
}

const TOGGLE_TOASTS = {
  on: {
    ok: { message: "Notifications on — even when your phone is locked" },
    failed: { message: "Couldn't enable notifications", tone: "error" },
  },
  off: {
    ok: { message: "Notifications off", tone: "info" },
    failed: { message: "Couldn't turn notifications off", tone: "error" },
  },
} as const;

/** The notifications switch, with the toasts that say how turning it on or off went. */
function NotificationsRow({ push }: Readonly<{ push: ReturnType<typeof usePush> }>) {
  const { supported, enabled, busy, enable, disable } = push;
  const { toast } = useToast();
  const titleId = useId();
  const detailId = useId();

  async function toggle(on: boolean) {
    const ok = on ? await enable() : await disable();
    toast(TOGGLE_TOASTS[on ? "on" : "off"][ok ? "ok" : "failed"]);
  }

  return (
    <SettingsRow
      icon={<RowIcon icon={enabled ? BellRing : Bell} className="bg-info-soft text-info" />}
      title="Notifications"
      titleId={titleId}
      detailId={detailId}
      detail={supported ? "New expenses, settlements and monthly reminders" : "Install the app to enable"}
    >
      <Switch
        checked={enabled}
        onCheckedChange={(on) => void toggle(on)}
        disabled={!supported || busy}
        aria-labelledby={titleId}
        // Says why it's off when it can't be used ("Install the app to enable").
        aria-describedby={detailId}
      />
    </SettingsRow>
  );
}

export default function AccountPage() {
  const me = useMe();
  const myId = useMyId() ?? "";
  const friendCount = useStore((s) => s.people.filter((p) => p.id !== myId).length);
  const { logout, isFirebaseConfigured } = useAuth();
  const { choice, setChoice } = useTheme();
  const push = usePush();
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const savedUpi = me?.upiId ?? "";

  function exportData() {
    // Read at click time: the page doesn't need to re-render on every store change.
    const { me: self, people, groups, expenses } = useStore.getState();
    downloadJson(buildExport({ me: self, people, groups, expenses }), exportFilename());
    toast({ message: "Your data is downloading" });
  }

  return (
    <div className="flex flex-col gap-[18px] md:mx-auto md:w-full md:max-w-[720px]">
      <PageHeader title="Account" className="mb-0" />
      <ProfileCard me={me} />
      <FriendsLink count={friendCount} />
      <UpiForm saved={savedUpi} />

      <SettingsSection title="Appearance" bordered={false}>
        <Segmented<ThemeChoice> aria-label="Theme" value={choice} onChange={setChoice} options={THEMES} pill className="w-full" />
      </SettingsSection>

      <SettingsSection title="Preferences">
        <NotificationsRow push={push} />
        <SettingsRow
          icon={<RowIcon icon={ShieldCheck} className="bg-positive-soft text-positive" />}
          title="Account"
          detail={isFirebaseConfigured ? "Signed in with Google · synced" : "Local — data on this device"}
        >
          <Badge>{isFirebaseConfigured ? "Google" : "Local"}</Badge>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Your data">
        <SettingsAction
          icon={<RowIcon icon={Download} className="bg-positive-soft text-positive" />}
          title="Download everything"
          detail="One JSON file with your groups, splits and settlements."
          onClick={exportData}
        />
        <SettingsAction
          icon={<RowIcon icon={Trash2} className="bg-negative-soft text-negative" />}
          title="Delete my account"
          detail="Permanently removes your data. Can't be undone."
          onClick={() => setConfirmDelete(true)}
          danger
        />
      </SettingsSection>

      {/* Not while notifications are switching: the push subscription is tied to this session. */}
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        onClick={logout}
        disabled={push.busy}
        className="rounded-full border-[1.5px] font-bold shadow-none"
      >
        <LogOut className="size-[18px]" aria-hidden /> Sign out
      </Button>
      <p className="pb-4 text-center text-xs text-text-2">Tally · Split expenses, settle over UPI</p>

      <DeleteAccountDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} />
    </div>
  );
}
