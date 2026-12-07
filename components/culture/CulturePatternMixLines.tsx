import { surveyPatternPieData } from "@/lib/culture/chartData";

/** CI org-chart card: five pattern lines with percents. */
export function CulturePatternMixLines({
  patterns,
}: {
  patterns: { label: string; count: number }[];
}) {
  const data = surveyPatternPieData(patterns);
  if (data.length === 0) return null;
  return (
    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
      {data.map((d, i) => (
        <span key={d.name}>
          {i > 0 ? " · " : null}
          {d.name} {d.sharePercent.toFixed(0)}%
        </span>
      ))}
    </p>
  );
}