export default function HireLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--xxii-bg)] text-[var(--xxii-text)]">
      <div className="mx-auto flex min-h-dvh w-full max-w-[90rem] flex-col px-4 py-10 sm:px-8 sm:py-12">
        <div className="mb-8 text-center sm:mb-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="XXII Century"
            className="mx-auto h-12 w-auto max-w-[min(100%,20rem)] opacity-95 sm:h-14 md:h-16"
          />
          <p className="mt-3 text-sm font-medium tracking-wide text-muted-foreground sm:text-base">
            Culture survey
          </p>
        </div>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}