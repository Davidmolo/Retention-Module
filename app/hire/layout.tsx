export default function HireLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--xxii-bg)] text-[var(--xxii-text)]">
      <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-4 py-10 sm:px-8 sm:py-12">
        {children}
      </div>
    </div>
  );
}