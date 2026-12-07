"use client";

import { useEffect, useRef, useState } from "react";
import type { CultureOverviewOrgChart } from "@/lib/culture/types";
import { CultureOrgChartCard } from "./CultureOrgChartCard";

const AUTO_MS = 4500;
const GAP_PX = 12;

export function CultureOrgChartCarousel({ charts }: { charts: CultureOverviewOrgChart[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (charts.length <= 1 || paused) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const id = window.setInterval(() => {
      const el = scrollerRef.current;
      if (!el) return;
      const card = el.querySelector<HTMLElement>("[data-org-chart-slide]");
      const step = (card?.offsetWidth ?? 280) + GAP_PX;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      if (el.scrollLeft >= maxScroll - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, AUTO_MS);

    return () => window.clearInterval(id);
  }, [charts.length, paused]);

  return (
    <div
      className="-mx-1"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Org charts"
      >
        {charts.map((chart) => (
          <div
            key={chart.id}
            data-org-chart-slide
            className="w-[min(88vw,280px)] shrink-0 snap-start sm:w-[280px]"
          >
            <CultureOrgChartCard
              chart={chart}
              memberCount={chart.memberCount}
              patternMixSource={chart.patternMixSource}
              patternMix={
                chart.patternMixSource === "members" ? chart.patternDistribution : null
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}