"use client";

import type { ReactNode } from "react";
import clsx from "clsx";
import Link from "next/link";
import { invitationStatusTag } from "@/lib/culture/invitationStatus";

/** Vertical rhythm for culture portal pages */
export const culturePageStackClass = "space-y-8 sm:space-y-10";

export const cultureFieldClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-[var(--xxii-blue)] focus-visible:ring-2 focus-visible:ring-[var(--xxii-blue)]/25";

export const cultureChartColors = [
  "var(--xxii-blue)",
  "oklch(0.72 0.14 85)",
  "var(--xxii-good)",
  "var(--xxii-risk)",
  "oklch(0.55 0.03 250)",
  "oklch(0.6 0.12 300)",
];

export function CultureCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={clsx("xxii-card overflow-hidden", className)}>{children}</div>
  );
}

export function CultureSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <CultureCard className={className}>
      <div className="flex min-h-[3rem] items-center justify-between gap-3 border-b border-border px-5 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
          {description ? (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action ? <div className="flex shrink-0 items-center">{action}</div> : null}
      </div>
      <div className="px-5 py-5 sm:px-6 sm:py-6">{children}</div>
    </CultureCard>
  );
}

export function CultureKpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint?: ReactNode;
}) {
  return (
    <CultureCard className="p-5 sm:p-6">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
      </p>
      {hint ? <div className="mt-2 text-[11px] text-muted-foreground">{hint}</div> : null}
    </CultureCard>
  );
}

export function CultureEmpty({ message }: { message: string }) {
  return (
    <CultureCard className="px-6 py-10 text-center text-sm text-muted-foreground">
      {message}
    </CultureCard>
  );
}

export function CultureBackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <CultureBrandLink href={href} className="mb-4 inline-flex text-sm">
      {children}
    </CultureBrandLink>
  );
}

export function CultureListRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={clsx(
        "flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 last:border-0 sm:px-6",
        className,
      )}
    >
      {children}
    </li>
  );
}

export function CultureBrandLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "font-medium text-[var(--xxii-blue)] underline-offset-4 hover:underline",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function CultureStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const s = status.toLowerCase();
  const tone =
    s === "open" || s === "active" || s === "complete"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
      : s === "new"
        ? "bg-[var(--xxii-blue-soft)] text-[var(--xxii-blue)]"
        : s === "closed"
          ? "bg-muted text-muted-foreground"
          : "bg-muted text-muted-foreground";
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        className,
        tone,
      )}
    >
      {status}
    </span>
  );
}

export function CultureInvitationStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const tag = invitationStatusTag(status);
  const tone =
    tag === "Complete"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
      : tag === "New"
        ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
        : tag === "Pending"
          ? "bg-[var(--xxii-blue-soft)] text-[var(--xxii-blue)]"
          : "bg-muted text-muted-foreground";
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        className,
        tone,
      )}
    >
      {tag}
    </span>
  );
}

export function CultureLoadingGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="xxii-card xxii-skeleton h-24 rounded-lg" />
      ))}
    </div>
  );
}