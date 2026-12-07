"use client";

import { useEffect, useState } from "react";
import { cultureApi } from "@/lib/culture/client";
import type { CulturePortalUser } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { text } from "@/src/constants/text";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import {
  culturePageStackClass,
  CultureBackLink,
  CultureCard,
  CultureSection,
} from "./ui";

export function CulturePortalUserDetailPanel({ id }: { id: string }) {
  const [user, setUser] = useState<CulturePortalUser | null>(null);

  useEffect(() => {
    cultureApi<CulturePortalUser>(`/api/culture/portal-users/${id}`).then(setUser);
  }, [id]);

  if (!user) {
    return <div className="xxii-card xxii-skeleton h-48 rounded-lg" />;
  }

  const fmt = (iso: string | null) => formatCultureDate(iso) || "—";

  return (
    <div className={culturePageStackClass}>
      <CultureBackLink href="/culture/users">{text.culture.backPortalUsers}</CultureBackLink>
      <CultureCard className="p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight">{user.name}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {[user.externalId, user.email].filter(Boolean).join(" · ")}
        </p>
      </CultureCard>
      <CultureSection title={text.culture.portalUserDetails}>
        <CultureDetailGrid>
          <CultureDetailRow label="User ID" value={user.id} mono />
          <CultureDetailRow label="External ID" value={user.externalId} />
          <CultureDetailRow label="Name" value={user.name} />
          <CultureDetailRow label="Email" value={user.email} />
          <CultureDetailRow label="Access level" value={user.accessLevel} />
          <CultureDetailRow label="City" value={user.city} />
          <CultureDetailRow label="Admin" value={user.isAdmin ? "Yes" : "No"} />
          <CultureDetailRow label="C-Filter" value={user.isCfilter ? "Yes" : "No"} />
          <CultureDetailRow label="Last login" value={fmt(user.lastLoginAt)} />
          <CultureDetailRow label="Added" value={fmt(user.sourceCreatedAt)} />
        </CultureDetailGrid>
      </CultureSection>
    </div>
  );
}