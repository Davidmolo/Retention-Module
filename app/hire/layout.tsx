export default function HireLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--xxii-bg)] text-[var(--xxii-text)]">
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-10 sm:px-8 sm:py-12">
        <div className="mb-10 text-center sm:mb-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="XXII Century"
            className="mx-auto h-8 w-auto opacity-90"
          />
          <p className="mt-2 text-xs text-muted-foreground">Culture survey</p>
        </div>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}