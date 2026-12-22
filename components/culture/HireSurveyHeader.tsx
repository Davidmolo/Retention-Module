import type { CultureBrand } from "@/lib/culture/brand";
import { CultureBrandLogo } from "./CultureBrandLogo";

export function HireSurveyHeader({ brand }: { brand: CultureBrand }) {
  return (
    <div className="mb-8 text-center sm:mb-10">
      <CultureBrandLogo
        slug={brand.slug}
        logoPath={brand.logoPath}
        name={brand.name}
        className="h-14 w-auto max-w-[min(100%,22rem)] object-contain sm:h-20"
      />
      <p className="mt-4 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        {brand.name}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">Work Style Assessment</p>
    </div>
  );
}