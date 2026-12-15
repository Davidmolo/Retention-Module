import type { CultureBrand } from "@/lib/culture/brand";
import { surveyLogoUsesDarkBackdrop } from "@/lib/culture/brand";

const LOGO_VERSION = "3";

export function HireSurveyHeader({ brand }: { brand: CultureBrand }) {
  const onDark = surveyLogoUsesDarkBackdrop(brand.slug);
  const src = `${brand.logoPath}${brand.logoPath.includes("?") ? "" : `?v=${LOGO_VERSION}`}`;

  return (
    <div className="mb-8 text-center sm:mb-10">
      <div
        className={
          onDark
            ? "mx-auto inline-flex max-w-full items-center justify-center rounded-2xl bg-black px-8 py-5 sm:px-10"
            : "mx-auto inline-flex max-w-full items-center justify-center px-2 py-2"
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={src}
          src={src}
          alt={brand.name}
          className="h-14 w-auto max-w-[min(100%,22rem)] object-contain sm:h-20"
        />
      </div>
      <p className="mt-4 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        {brand.name}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">Culture survey</p>
    </div>
  );
}