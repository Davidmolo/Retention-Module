import { text } from "@/src/constants/text";
import type { CultureBrand } from "@/lib/culture/brand";

export function HireSurveyHeader({ brand }: { brand: CultureBrand }) {
  return (
    <div className="mb-8 text-center sm:mb-10">
      <div className="mx-auto inline-flex max-w-full items-center justify-center px-2 py-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={brand.logoPath}
          alt={brand.name}
          className="h-12 w-auto max-w-[min(100%,20rem)] object-contain opacity-95 sm:h-14 md:h-16"
        />
      </div>
      <p className="mt-3 text-sm font-medium tracking-wide text-muted-foreground sm:text-base">
        {text.culture.hireSurveySubtitle}
      </p>
    </div>
  );
}