"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cultureApi } from "@/lib/culture/client";
import { cultureApplicantApplyUrl } from "@/lib/culture/publicLinks";
import { DEFAULT_IDEAL_PROFILE, type CulturePosition } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { cn } from "@/lib/utils";
import {
  cultureFieldClass,
  culturePageStackClass,
  CultureBrandLink,
  CultureCard,
  CultureEmpty,
  CultureListRow,
  CultureStatusBadge,
} from "./ui";

export function CulturePositionsPanel() {
  const [items, setItems] = useState<CulturePosition[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);

  function refresh() {
    cultureApi<{ items: CulturePosition[] }>("/api/culture/positions")
      .then((d) => setItems(d.items))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await cultureApi("/api/culture/positions", {
      method: "POST",
      body: JSON.stringify({ title, idealProfile: DEFAULT_IDEAL_PROFILE }),
    });
    setTitle("");
    refresh();
  }

  const companySlug = process.env.NEXT_PUBLIC_CULTURE_COMPANY_SLUG?.trim() || "xxii-century";

  return (
  <div className={culturePageStackClass}>
      <CultureCard className="p-5 sm:p-6">
        <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            className={cultureFieldClass + " flex-1"}
            placeholder="New position title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button type="submit" size="lg" className="shrink-0 sm:min-w-[7rem]">
            Add position
          </Button>
        </form>
      </CultureCard>

      {loading ? (
        <div className="xxii-card xxii-skeleton h-40 rounded-lg" />
      ) : items.length === 0 ? (
        <CultureEmpty message={text.culture.emptyPositions} />
      ) : (
        <CultureCard>
          <ul>
            {items.map((p) => (
              <CultureListRow key={p.id}>
                <div className="min-w-0 flex-1">
                  <CultureBrandLink href={`/culture/positions/${p.id}`} className="font-semibold">
                    {p.title}
                  </CultureBrandLink>
                  <p className="mt-2 max-w-full break-all font-mono text-[11px] leading-relaxed text-muted-foreground">
                    {cultureApplicantApplyUrl(companySlug, p.slug)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <CultureStatusBadge status={p.status} />
                  <Link
                    href={`/culture/positions/${p.id}`}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                  >
                    Manage
                  </Link>
                </div>
              </CultureListRow>
            ))}
          </ul>
        </CultureCard>
      )}
    </div>
  );
}