"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cultureApi } from "@/lib/culture/client";
import { formatCultureDate } from "@/lib/culture/formatDate";
import type { CultureOrgChart } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { CultureOrgChartCard } from "./CultureOrgChartCard";
import {
  culturePageStackClass,
  CultureBrandLink,
  CultureCard,
  CultureEmpty,
  CultureListRow,
  CultureStatusBadge,
} from "./ui";

type ViewMode = "card" | "list";

export function CultureOrgChartsPanel() {
  const [items, setItems] = useState<CultureOrgChart[]>([]);
  const [view, setView] = useState<ViewMode>("card");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cultureApi<{ items: CultureOrgChart[] }>("/api/culture/org-charts")
      .then((d) => setItems(d.items))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <CultureCard className="p-6 text-sm text-muted-foreground">{text.culture.loading}</CultureCard>;
  }

  return (
    <div className={culturePageStackClass}>
      <CultureCard className="border-dashed bg-muted/15 p-4 text-xs leading-relaxed text-muted-foreground">
        {text.culture.orgChartMixNote}
      </CultureCard>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant={view === "card" ? "default" : "outline"}
          onClick={() => setView("card")}
        >
          Card
        </Button>
        <Button
          type="button"
          size="sm"
          variant={view === "list" ? "default" : "outline"}
          onClick={() => setView("list")}
        >
          List
        </Button>
      </div>

      {items.length === 0 ? (
        <CultureEmpty message={text.culture.emptyOrgCharts} />
      ) : view === "card" ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <li key={c.id}>
              <CultureOrgChartCard chart={c} />
            </li>
          ))}
        </ul>
      ) : (
        <CultureCard>
          <ul>
            {items.map((c) => (
              <CultureListRow key={c.id}>
                <div className="min-w-0 flex-1">
                  <CultureBrandLink href={`/culture/org-charts/${c.id}`} className="font-semibold">
                    {c.name}
                  </CultureBrandLink>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[c.externalId, c.assignedTo].filter(Boolean).join(" | ")}
                    {c.sourceModifiedAt
                      ? ` · Updated ${formatCultureDate(c.sourceModifiedAt)}`
                      : ""}
                  </p>
                </div>
                <CultureStatusBadge status={c.status} />
              </CultureListRow>
            ))}
          </ul>
        </CultureCard>
      )}
    </div>
  );
}