import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A titled block on the Account page; `bordered` wraps its rows in one rounded list. */
export function SettingsSection({
  title,
  bordered = true,
  children,
}: Readonly<{ title: string; bordered?: boolean; children: React.ReactNode }>) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <h2 id={id} className="text-base font-bold text-text">
        {title}
      </h2>
      {bordered ? (
        // overflow-hidden rounds the rows' hover fill; row focus rings are drawn inset so it can't clip them.
        <div className="divide-y-[1.5px] divide-border overflow-hidden rounded-[20px] border-[1.5px] border-border">{children}</div>
      ) : (
        children
      )}
    </section>
  );
}

/** The coloured tile at the start of a row. */
export function RowIcon({ icon: Icon, className }: Readonly<{ icon: LucideIcon; className: string }>) {
  return (
    <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-[12px]", className)}>
      <Icon className="size-[18px]" strokeWidth={1.8} />
    </span>
  );
}

function RowText({
  title,
  detail,
  titleId,
  detailId,
}: Readonly<{ title: string; detail: string; titleId?: string; detailId?: string }>) {
  return (
    <span className="min-w-0 flex-1">
      <span id={titleId} className="block text-[0.9375rem] font-bold">
        {title}
      </span>
      <span id={detailId} className="block text-[0.8125rem] font-normal text-text-2">
        {detail}
      </span>
    </span>
  );
}

/**
 * A row that shows something, with an optional control at the end (a Switch,
 * a badge). Pass the ids to label and describe that control by the row's text.
 */
export function SettingsRow({
  icon,
  title,
  detail,
  titleId,
  detailId,
  children,
}: Readonly<{
  icon: React.ReactNode;
  title: string;
  detail: string;
  titleId?: string;
  detailId?: string;
  children?: React.ReactNode;
}>) {
  return (
    <div className="flex items-center gap-3 p-3.5 text-text">
      {icon}
      <RowText title={title} detail={detail} titleId={titleId} detailId={detailId} />
      {children}
    </div>
  );
}

/** A whole row that's one button. */
export function SettingsAction({
  icon,
  title,
  detail,
  onClick,
  danger = false,
}: Readonly<{ icon: React.ReactNode; title: string; detail: string; onClick: () => void; danger?: boolean }>) {
  const titleId = useId();
  const detailId = useId();
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      // Named by the title, with the sentence under it as the description.
      aria-labelledby={titleId}
      aria-describedby={detailId}
      className={cn(
        // Inset focus ring and no press-shrink: the row fills a clipped, rounded list.
        "h-auto w-full justify-start gap-3 rounded-none p-3.5 text-left whitespace-normal focus-visible:ring-inset focus-visible:-outline-offset-2 active:scale-100",
        danger ? "text-negative hover:bg-negative-soft hover:text-negative" : "text-text hover:bg-surface-2 hover:text-text",
      )}
    >
      {icon}
      <RowText title={title} detail={detail} titleId={titleId} detailId={detailId} />
    </Button>
  );
}
