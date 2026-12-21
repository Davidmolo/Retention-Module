"use client";

import type { TraitScores } from "@/lib/culture/types";
import { CI_GRAPH, CI_PRIMARY, CI_SECONDARY } from "@/lib/culture/ciGraphTheme";

const TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function xPos(value: number, left: number, width: number) {
  return left + (value / 10) * width;
}

export function CiTraitProfileChart({
  title,
  scores,
  arrow,
}: {
  title: string;
  scores: TraitScores;
  arrow?: number | null;
}) {
  const w = 560;
  const labelW = 44;
  const plotLeft = labelW + 8;
  const plotW = w - plotLeft - 12;
  const innerPad = 10;
  const chartLeft = plotLeft + innerPad;
  const chartW = plotW - innerPad * 2;
  const titleBand = 18;
  const scaleBand = 16;
  const boxTop = titleBand + scaleBand;
  const rowH = 22;
  const primaryTop = boxTop + 12;
  const primaryH = rowH * 4;
  const euY = primaryTop + primaryH + 6;
  const dividerY = euY + 14;
  const secondaryTop = dividerY + 18;
  const boxBottom = secondaryTop + rowH * 2 + 12;
  const h = boxBottom + 8;

  const primaryY = (i: number) => primaryTop + rowH * i + rowH / 2;
  const secondaryY = (i: number) => secondaryTop + rowH * i + rowH / 2;

  const pts = CI_PRIMARY.map((axis, i) => ({
    x: xPos(scores[axis], chartLeft, chartW),
    y: primaryY(i),
    axis,
    color: CI_GRAPH[axis],
  }));

  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div className="w-full max-w-2xl">
      <h3 className="mb-3 text-center text-base font-semibold text-foreground">{title}</h3>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label={title}>
        {TICKS.map((t) => (
          <text
            key={`scale-${t}`}
            x={xPos(t, chartLeft, chartW)}
            y={titleBand + 10}
            textAnchor="middle"
            fontSize={10}
            fill={CI_GRAPH.label}
          >
            {t}
          </text>
        ))}

        <rect x={plotLeft} y={boxTop} width={plotW} height={boxBottom - boxTop} fill="#fff" stroke={CI_GRAPH.border} strokeWidth={1.2} />

        {TICKS.map((t) => {
          const x = xPos(t, chartLeft, chartW);
          return (
            <g key={`grid-${t}`}>
              <text x={x} y={dividerY + 12} textAnchor="middle" fontSize={10} fill={CI_GRAPH.label}>
                {t}
              </text>
              <line x1={x} y1={boxTop} x2={x} y2={boxBottom} stroke={CI_GRAPH.grid} strokeWidth={0.45} />
            </g>
          );
        })}
        <line x1={plotLeft} y1={dividerY} x2={plotLeft + plotW} y2={dividerY} stroke={CI_GRAPH.border} strokeWidth={1} />

        {CI_PRIMARY.map((axis, i) => (
          <text key={axis} x={labelW} y={primaryY(i) + 4} textAnchor="end" fontSize={12} fontWeight={600} fill={CI_GRAPH.label}>
            {axis}
          </text>
        ))}
        <text x={labelW} y={euY + 4} textAnchor="end" fontSize={10} fill={CI_GRAPH.label}>
          EU = {scores.EU}
        </text>

        {CI_SECONDARY.map((axis, i) => (
          <text key={axis} x={labelW} y={secondaryY(i) + 4} textAnchor="end" fontSize={12} fontWeight={600} fill={CI_GRAPH.label}>
            {axis}
          </text>
        ))}

        <path d={pathD} fill="none" stroke={CI_GRAPH.line} strokeWidth={1.6} />

        {pts.map((p) => (
          <circle key={p.axis} cx={p.x} cy={p.y} r={6} fill={p.color} stroke="#202124" strokeWidth={0.7} />
        ))}

        {arrow != null && Number.isFinite(arrow) ? (
          <g>
            <line
              x1={xPos(arrow, chartLeft, chartW)}
              y1={dividerY - 2}
              x2={xPos(arrow, chartLeft, chartW)}
              y2={primaryTop - 2}
              stroke={CI_GRAPH.arrow}
              strokeWidth={2.2}
            />
            <polygon
              points={`${xPos(arrow, chartLeft, chartW)},${primaryTop - 6} ${xPos(arrow, chartLeft, chartW) - 7},${primaryTop + 6} ${xPos(arrow, chartLeft, chartW) + 7},${primaryTop + 6}`}
              fill={CI_GRAPH.arrow}
            />
          </g>
        ) : null}

        {CI_SECONDARY.map((axis, i) => {
          const cx = xPos(scores[axis], chartLeft, chartW);
          const cy = secondaryY(i);
          return <circle key={axis} cx={cx} cy={cy} r={6} fill={CI_GRAPH[axis]} stroke="#202124" strokeWidth={0.7} />;
        })}
      </svg>
    </div>
  );
}