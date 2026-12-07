import { Suspense } from "react";
import { CultureModuleHeader } from "@/components/culture/CultureModuleHeader";
import { Navigation } from "@/components/Navigation";

export default function CultureLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh w-full max-w-[100vw] overflow-x-hidden bg-background pt-14 md:pl-60 md:pt-0">
      <Navigation currentPage="culture-survey" />
      <main className="mx-auto w-full min-w-0 max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <CultureModuleHeader />
        <Suspense
          fallback={
            <div className="xxii-card p-8 text-sm text-muted-foreground">
              Loading…
            </div>
          }
        >
          {children}
        </Suspense>
      </main>
    </div>
  );
}