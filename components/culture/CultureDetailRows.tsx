import type { ReactNode } from "react";

export function CultureDetailRow({
  label,
  value,
  children,
  mono,
}: {
  label: string;
  value?: string | null;
  children?: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      {children ?? (
        <span
          className={
            mono
              ? "font-mono text-xs text-foreground sm:text-right"
              : "text-sm text-foreground sm:text-right"
          }
        >
          {value?.trim() ? value : "—"}
        </span>
      )}
    </div>
  );
}

export function CultureDetailGrid({ children }: { children: ReactNode }) {
  return <dl className="divide-y divide-border">{children}</dl>;
}