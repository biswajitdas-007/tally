import { TallyLogo } from "@/components/app/logo";
import { SPHERES } from "@/components/landing/palette";
import { BRAND_COLORS } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * The playful shapes around the invite (fixed brand colours, like the
 * landing's). They stay in the top band and out at the edges, so they never
 * sit behind the headline or the copy.
 */
function Decor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="absolute top-[110px] left-7 size-11 rounded-full" style={{ background: SPHERES.magenta }} />
      <span className="absolute top-[96px] right-[34px] size-[26px] rounded-full" style={{ background: SPHERES.sun }} />
      <span
        className="absolute top-[176px] right-[30px] size-10 rotate-[14deg] rounded-[12px]"
        style={{ background: BRAND_COLORS.violet }}
      />
      <span className="absolute top-[196px] left-[44px] size-[22px] rounded-full" style={{ background: SPHERES.sky }} />
    </div>
  );
}

/**
 * The invite page's frame: logo at the top, the message in the middle and the
 * action at the bottom, on a faint sky wash.
 */
export function JoinLayout({ children, action }: Readonly<{ children: React.ReactNode; action?: React.ReactNode }>) {
  return (
    // One <main> for the whole page, so the logo and the action sit inside a landmark too.
    <main className="relative flex min-h-dvh flex-col items-center bg-[color-mix(in_srgb,var(--sky)_6%,var(--bg))] px-6 pt-[max(var(--safe-top),28px)] pb-[max(var(--safe-bottom),32px)] text-text">
      <Decor />
      <TallyLogo size={30} className="relative" />
      <div className="relative flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
        {children}
      </div>
      {action && <div className="relative flex w-full max-w-sm flex-col gap-3.5">{action}</div>}
    </main>
  );
}

/** The tilted tile above the headline. */
export function JoinTile({ children, className }: Readonly<{ children: React.ReactNode; className?: string }>) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-24 -rotate-6 items-center justify-center rounded-[30px] bg-sky text-on-tile shadow-[0_20px_40px_color-mix(in_srgb,var(--sky)_30%,transparent)]",
        className,
      )}
    >
      {children}
    </span>
  );
}
