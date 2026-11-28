import { Avatar } from "@/components/ui/avatar";
import type { Person } from "@/lib/types";

/** Who's signed in: the ink card at the top of Account. */
export function ProfileCard({ me }: Readonly<{ me: Person | null }>) {
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-[28px] border border-hero-border bg-hero p-5 text-white">
      <span aria-hidden className="pointer-events-none absolute -right-6 -bottom-9 size-[120px] rounded-full bg-hero-2" />
      <Avatar person={me} size="xl" className="relative size-[68px] border-[3px] border-white text-2xl" />
      <div className="relative min-w-0">
        <p className="truncate text-xl font-bold">{me?.name ?? "You"}</p>
        <p className="truncate text-sm text-hero-muted">{me?.email ?? "Signed in"}</p>
      </div>
    </div>
  );
}
