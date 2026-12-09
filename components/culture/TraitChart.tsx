"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TRAIT_AXES, type IdealProfile, type TraitScores } from "@/lib/culture/types";
import { ChartFrame, useChartsReady } from "./ChartFrame";

const CHART_STROKE = "#2f6fed";

function scoresToSeries(scores: TraitScores) {
  return TRAIT_AXES.map((axis) => ({
    axis,
    value: scores[axis],
  }));
}

export function TraitChart({
  scores,
  title,
  compact,
  borderless,
  arrow,
}: {
  scores: TraitScores;
  title: string;
  compact?: boolean;
  borderless?: boolean;
  /** Average of A–D dots (CI-style energy arrow) */
  arrow?: number | null;
}) {
  const ready = useChartsReady();
  const data = scoresToSeries(scores);
  const wrap = borderless ? "p-0" : "xxii-card p-3 sm:p-4";
  const heightClass = compact ? "h-[120px]" : "h-52 sm:h-56";

  return (
    <div className={wrap}>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {ready ? (
        <ChartFrame heightClass={heightClass}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8eef8" vertical={false} />
              <XAxis dataKey="axis" tick={{ fontSize: 10 }} stroke="#94a3b8" />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} width={24} stroke="#94a3b8" />
              <Tooltip contentStyle={{ borderRadius: 12, borderColor: "#e4ebf5" }} />
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHART_STROKE}
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
              {arrow != null && Number.isFinite(arrow) ? (
                <ReferenceLine
                  y={arrow}
                  stroke="#c2410c"
                  strokeDasharray="5 4"
                  label={{
                    value: `Arrow ${arrow.toFixed(1)}`,
                    position: "insideTopRight",
                    fontSize: 10,
                    fill: "#c2410c",
                  }}
                />
              ) : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      ) : (
        <div className={`xxii-skeleton rounded-md ${heightClass}`} />
      )}
      <p className="mt-1 text-[10px] text-muted-foreground">EU {scores.EU}</p>
    </div>
  );
}

export function IdealTraitSparkline({
  ideal,
  variant = "card",
}: {
  ideal: IdealProfile;
  /** `inline` — short chart for overview list rows (no card, minimal height) */
  variant?: "card" | "inline";
}) {
  const scores = { ...ideal.axisScores, EU: (ideal.euMin + ideal.euMax) / 2 } as TraitScores;

  if (variant === "inline") {
    return (
      <IdealTraitInlineChart scores={scores} />
    );
  }

  return <TraitChart scores={scores} title="Ideal profile" compact />;
}

function IdealTraitInlineChart({ scores }: { scores: TraitScores }) {
  const ready = useChartsReady();
  const data = scoresToSeries(scores);

  return (
    <div
      className="w-[132px] shrink-0 sm:w-[140px]"
      title="Target trait shape for this role (A–L). Compare applicants on the position page."
    >
      <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        Ideal traits
      </p>
      {ready ? (
        <ChartFrame heightClass="h-[72px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 2, right: 4, left: -18, bottom: 0 }}>
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHART_STROKE}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      ) : (
        <div className="xxii-skeleton h-[72px] rounded-md" />
      )}
    </div>
  );
}