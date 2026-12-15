import { surveyLogoSrc } from "@/lib/culture/brand";

export function CultureBrandLogo({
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
  const src = bust ? `${surveyLogoSrc(logoPath)}&r=${bust}` : surveyLogoSrc(logoPath);

  return (
    <div className="inline-flex items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={src} src={src} alt={name} className={className} />
    </div>
  );
}