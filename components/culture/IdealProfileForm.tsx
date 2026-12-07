"use client";

import { TRAIT_AXES, type IdealProfile, type TraitAxis } from "@/lib/culture/types";
import { cultureFieldClass } from "./ui";

export function IdealProfileForm({
  value,
  onChange,
}: {
  value: IdealProfile;
  onChange: (p: IdealProfile) => void;
}) {
  const setAxis = (axis: TraitAxis, n: number) => {
    onChange({
      ...value,
      axisScores: { ...value.axisScores, [axis]: Math.max(0, Math.min(10, n)) },
    });
  };

  return (
    <div className="space-y-4">
      <label className="block text-sm">
        <span className="text-xs font-medium text-muted-foreground">Pattern key</span>
        <input
          className={cultureFieldClass + " mt-1"}
          value={value.patternKey}
          onChange={(e) => onChange({ ...value, patternKey: e.target.value })}
        />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TRAIT_AXES.map((axis) => (
          <label key={axis} className="text-xs font-medium text-muted-foreground">
            {axis}
            <input
              type="number"
              min={0}
              max={10}
              step={1}
              className={cultureFieldClass + " mt-1"}
              value={value.axisScores[axis]}
              onChange={(e) => setAxis(axis, Number(e.target.value))}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <label className="text-xs font-medium text-muted-foreground">
          EU min
          <input
            type="number"
            className={cultureFieldClass + " mt-1 w-28"}
            value={value.euMin}
            onChange={(e) => onChange({ ...value, euMin: Number(e.target.value) })}
          />
        </label>
        <label className="text-xs font-medium text-muted-foreground">
          EU max
          <input
            type="number"
            className={cultureFieldClass + " mt-1 w-28"}
            value={value.euMax}
            onChange={(e) => onChange({ ...value, euMax: Number(e.target.value) })}
          />
        </label>
      </div>
    </div>
  );
}