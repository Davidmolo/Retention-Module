import { surveyLogoSrc, surveyLogoUsesDarkBackdrop } from "@/lib/culture/brand";

export function CultureBrandLogo({
  slug,
  logoPath,
  name,
  className = "h-14 w-auto max-w-[12rem] object-contain sm:h-16",
  bust,
}: {
  slug: string;
  logoPath: string;
  name: string;
  className?: string;
  /** Bust browser cache after upload (Settings). */
  bust?: number;
}) {
  const onDark = surveyLogoUsesDarkBackdrop(slug);
  const src = bust ? `${surveyLogoSrc(logoPath)}&r=${bust}` : surveyLogoSrc(logoPath);

  return (
    <div
      className={
        onDark
          ? "inline-flex items-center justify-center rounded-xl bg-black px-6 py-4"
          : "inline-flex items-center justify-center"
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={src} src={src} alt={name} className={className} />
    </div>
  );
}