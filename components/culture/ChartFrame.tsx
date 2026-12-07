"use client";

import { useEffect, useState, type ReactNode } from "react";
import clsx from "clsx";

/** Recharts needs a parent with explicit height; width 100% alone often renders 0px. */
export function ChartFrame({
  children,
  className,
  heightClass = "h-52 sm:h-56",
}: {
  children: ReactNode;
  className?: string;
  heightClass?: string;
}) {
  return (
    <div
      className={clsx(
        "w-full min-w-0 max-w-full overflow-hidden",
        heightClass,
        className,
      )}
    >
      {children}
    </div>
  );
}

export function useChartsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}