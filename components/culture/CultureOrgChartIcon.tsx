/** Minimal org-tree icon (CI home widget style). */
export function CultureOrgChartIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 56"
      className={className}
      aria-hidden
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="28" y="4" width="24" height="14" rx="3" className="fill-[var(--xxii-blue)]/15 stroke-[var(--xxii-blue)]" strokeWidth="1.5" />
      <path d="M40 18v8" className="stroke-[var(--xxii-blue)]/50" strokeWidth="1.5" />
      <path d="M16 26h48" className="stroke-[var(--xxii-blue)]/50" strokeWidth="1.5" />
      <path d="M16 26v6M40 26v6M64 26v6" className="stroke-[var(--xxii-blue)]/50" strokeWidth="1.5" />
      <rect x="4" y="32" width="24" height="14" rx="3" className="fill-muted stroke-border" strokeWidth="1.5" />
      <rect x="28" y="32" width="24" height="14" rx="3" className="fill-muted stroke-border" strokeWidth="1.5" />
      <rect x="52" y="32" width="24" height="14" rx="3" className="fill-muted stroke-border" strokeWidth="1.5" />
    </svg>
  );
}