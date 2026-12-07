"use client";

import { useEffect, useState } from "react";
import { cultureApi } from "@/lib/culture/client";
import { formatCultureDate } from "@/lib/culture/formatDate";
import type { CulturePortalUser } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import {
  culturePageStackClass,
  CultureCard,
  CultureEmpty,
  CultureBrandLink,
  CultureListRow,
} from "./ui";

export function CulturePortalUsersPanel() {
  const [items, setItems] = useState<CulturePortalUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cultureApi<{ items: CulturePortalUser[] }>("/api/culture/portal-users")
      .then((d) => setItems(d.items))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <CultureCard className="p-6 text-sm text-muted-foreground">{text.culture.loading}</CultureCard>;
  }

  return (
    <div className={culturePageStackClass}>
      <CultureCard className="mb-4 border-dashed bg-muted/20 p-4 text-xs text-muted-foreground">
        {text.culture.portalUsersNote}
      </CultureCard>
      {items.length === 0 ? (
        <CultureEmpty message={text.culture.emptyPortalUsers} />
      ) : (
        <CultureCard>
          <ul>
          {items.map((u) => (
            <CultureListRow key={u.id}>
              <div className="min-w-0 flex-1">
                <CultureBrandLink href={`/culture/users/${u.id}`} className="font-semibold">
                  {u.name}
                </CultureBrandLink>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[
                    u.email,
                    u.accessLevel,
                    u.isAdmin ? "Admin" : null,
                    u.lastLoginAt
                      ? `Last login ${formatCultureDate(u.lastLoginAt)}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </CultureListRow>
          ))}
          </ul>
        </CultureCard>
      )}
    </div>
  );
}