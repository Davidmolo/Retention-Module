"use client";

import type { TraitScores } from "@/lib/culture/types";
import { CI_GRAPH, CI_PRIMARY, CI_SECONDARY } from "@/lib/culture/ciGraphTheme";

const TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function xPos(value: number, plotLeft: number, plotWidth: number) {
  return plotLeft + (value / 10) * plotWidth;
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
  const w = 520;
  const labelW = 28;
  const plotLeft = labelW + 8;
  const plotW = w - plotLeft - 12;
  const scaleTop = 22;
  const rowH = 20;
  const primaryTop = scaleTop + 14;
  const primaryH = rowH * 4;
  const euY = primaryTop + primaryH + 4;
  const dividerY = euY + 14;
  const secondaryTop = dividerY + 14;
  const secondaryH = rowH * 2;
  const h = secondaryTop + secondaryH + 10;

  const primaryY = (i: number) => primaryTop + rowH * i + rowH / 2;
  const secondaryY = (i: number) => secondaryTop + rowH * i + rowH / 2;

  const pts = CI_PRIMARY.map((axis, i) => ({
    x: xPos(scores[axis], plotLeft, plotW),
    y: primaryY(i),
    axis,
    color: CI_GRAPH[axis],
  }));

  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div className="w-full max-w-xl">
      <h3 className="mb-2 text-center text-sm font-semibold text-foreground">{title}</h3>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label={title}>
        <rect x={plotLeft} y={scaleTop} width={plotW} height={h - scaleTop - 4} fill="#fff" stroke={CI_GRAPH.border} strokeWidth={1.2} />
        {TICKS.map((t) => {
          const x = xPos(t, plotLeft, plotW);
          return (
            <g key={`top-${t}`}>
              <text x={x} y={scaleTop - 2} textAnchor="middle" fontSize={9} fill={CI_GRAPH.label}>
                {t}
              </text>
              <line x1={x} y1={scaleTop} x2={x} y2={dividerY} stroke={CI_GRAPH.grid} strokeWidth={0.5} />
            </g>
          );
        })}
        {TICKS.map((t) => {
          const x = xPos(t, plotLeft, plotW);
          return (
            <text key={`mid-${t}`} x={x} y={dividerY + 10} textAnchor="middle" fontSize={9} fill={CI_GRAPH.label}>
              {t}
            </text>
          );
        })}
        <line x1={plotLeft} y1={dividerY} x2={plotLeft + plotW} y2={dividerY} stroke={CI_GRAPH.border} strokeWidth={1} />

        {CI_PRIMARY.map((axis, i) => (
          <text key={axis} x={labelW} y={primaryY(i) + 4} textAnchor="end" fontSize={11} fontWeight={600} fill={CI_GRAPH.label}>
            {axis}
          </text>
        ))}
        <text x={labelW} y={euY + 4} textAnchor="end" fontSize={9} fill={CI_GRAPH.label}>
          EU = {scores.EU}
        </text>

        {CI_SECONDARY.map((axis, i) => (
          <text key={axis} x={labelW} y={secondaryY(i) + 4} textAnchor="end" fontSize={11} fontWeight={600} fill={CI_GRAPH.label}>
            {axis}
          </text>
        ))}

        <path d={pathD} fill="none" stroke={CI_GRAPH.line} strokeWidth={1.5} />

        {pts.map((p) => (
          <circle key={p.axis} cx={p.x} cy={p.y} r={5} fill={p.color} stroke="#202124" strokeWidth={0.6} />
        ))}

        {arrow != null && Number.isFinite(arrow) ? (
          <g>
            <line
              x1={xPos(arrow, plotLeft, plotW)}
              y1={primaryTop + primaryH}
              x2={xPos(arrow, plotLeft, plotW)}
              y2={primaryTop + primaryH - 14}
              stroke={CI_GRAPH.arrow}
              strokeWidth={1.5}
            />
            <polygon
              points={`${xPos(arrow, plotLeft, plotW)},${primaryTop + primaryH - 16} ${xPos(arrow, plotLeft, plotW) - 4},${primaryTop + primaryH - 8} ${xPos(arrow, plotLeft, plotW) + 4},${primaryTop + primaryH - 8}`}
              fill={CI_GRAPH.arrow}
            />
          </g>
        ) : null}

        {CI_SECONDARY.map((axis, i) => {
          const x = xPos(scores[axis], plotLeft, plotW);
          const y = secondaryY(i);
          return <circle key={axis} cx={x} cy={y} r={5} fill={CI_GRAPH[axis]} stroke="#202124" strokeWidth={0.6} />;
        })}
      </svg>
    </div>
  );
}