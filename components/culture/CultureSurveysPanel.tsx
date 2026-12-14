"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cultureApi } from "@/lib/culture/client";
import { formatCultureDate } from "@/lib/culture/formatDate";
import type { CultureCompanyOption, CultureSurveySession } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { TraitChart } from "./TraitChart";
import { CultureEmpty, cultureFieldClass } from "./ui";

export function CultureSurveysPanel() {
  const [companies, setCompanies] = useState<CultureCompanyOption[]>([]);
  const [companyFilter, setCompanyFilter] = useState("");
  const [items, setItems] = useState<CultureSurveySession[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSurveys = useCallback((companyId: string) => {
    setLoading(true);
    const q = companyId ? `?companyId=${encodeURIComponent(companyId)}` : "";
    cultureApi<{ items: CultureSurveySession[] }>(`/api/culture/surveys${q}`)
      .then((d) => setItems(d.items))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    cultureApi<{ items: CultureCompanyOption[] }>("/api/culture/companies")
      .then((d) => setCompanies(d.items))
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadSurveys(companyFilter);
  }, [companyFilter, loadSurveys]);

  const showCompanyFilter = companies.length > 1;

  return (
    <div className="space-y-4">
      {showCompanyFilter ? (
        <label className="flex max-w-xs flex-col gap-1 text-sm">
          <span className="text-xs font-medium text-muted-foreground">
            {text.culture.surveysCompanyLabel}
          </span>
          <select
            className={cultureFieldClass}
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
          >
            <option value="">{text.culture.surveysCompanyFilterAll}</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {loading ? (
        <div className="xxii-card xxii-skeleton h-48 rounded-lg" />
      ) : !items.length ? (
        <CultureEmpty message={text.culture.emptySurveys} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {items.map((s) => {
            const name = [s.firstName, s.lastName].filter(Boolean).join(" ");
            return (
              <Link
                key={s.id}
                href={`/culture/surveys/${s.id}`}
                className="xxii-card flex flex-col p-5 transition hover:border-[var(--xxii-blue)]/35 hover:shadow-sm sm:p-6"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{name || "—"}</p>
                    <p className="truncate text-xs text-muted-foreground">{s.email}</p>
                    {s.companyName && showCompanyFilter ? (
                      <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {s.companyName}
                      </span>
                    ) : null}
                  </div>
                  {s.patternLabel ? (
                    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                      {s.patternLabel}
                    </span>
                  ) : null}
                </div>
                {s.traitScores ? (
                  <div className="mt-3 flex-1">
                    <TraitChart scores={s.traitScores} title="Trait profile" compact borderless />
                  </div>
                ) : null}
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {s.completedAt ? formatCultureDate(s.completedAt) : ""}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}