export default function HireLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--xxii-bg)] text-[var(--xxii-text)]">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-12 sm:max-w-lg sm:px-8 sm:py-14">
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