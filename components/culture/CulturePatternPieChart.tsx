"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { surveyPatternPieData } from "@/lib/culture/chartData";
import { ChartFrame, useChartsReady } from "./ChartFrame";

/** Culture Index style: full pie, top 4 + Other, percent callout labels (max 5 slices). */
const SLICE_COLORS = ["#2f6fed", "#22c55e", "#eab308", "#ef4444", "#94a3b8"];

function pieLabel({
  name,
  percent,
}: {
  name?: string;
  percent?: number;
}) {
  if (percent == null || percent < 0.04) return "";
  return `${name} ${(percent * 100).toFixed(1)}%`;
}

export function CulturePatternPieChart({
  patterns,
  heightClass = "h-52 sm:h-56",
  compact,
}: {
  patterns: { label: string; count: number }[];
  heightClass?: string;
  compact?: boolean;
}) {
  const ready = useChartsReady();
  const data = surveyPatternPieData(patterns);

  if (!ready) {
    return <div className={`xxii-skeleton rounded-lg ${heightClass}`} />;
  }

  if (data.length === 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground ${heightClass}`}
      >
        No survey data
      </div>
    );
  }

  return (
    <ChartFrame heightClass={heightClass}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={compact ? { top: 8, right: 24, left: 24, bottom: 8 } : undefined}>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={compact ? 56 : 88}
            labelLine={!compact}
            label={compact ? false : (props) => pieLabel(props)}
            isAnimationActive={false}
          >
            {data.map((d, i) => (
              <Cell
                key={d.name}
                fill={d.name === "Other" ? SLICE_COLORS[4] : SLICE_COLORS[i % 4]}
              />
            ))}
          </Pie>
          {compact ? null : (
            <Tooltip
              formatter={(value) => [Number(value ?? 0), "Surveys"]}
              contentStyle={{ borderRadius: 12, borderColor: "#e4ebf5" }}
            />
          )}
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}