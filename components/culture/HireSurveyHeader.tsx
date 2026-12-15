import type { CultureBrand } from "@/lib/culture/brand";

export function HireSurveyHeader({ brand }: { brand: CultureBrand }) {
  return (
    <div className="mb-8 text-center sm:mb-10">
      <div className="mx-auto inline-flex max-w-full items-center justify-center px-2 py-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={brand.slug}
          src={brand.logoPath}
          alt={brand.name}
          className="h-12 w-auto max-w-[min(100%,20rem)] object-contain sm:h-16 md:h-20"
        />
      </div>
      <p className="mt-3 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        {brand.name}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">Culture survey</p>
    </div>
  );
}