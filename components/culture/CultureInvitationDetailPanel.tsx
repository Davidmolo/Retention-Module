"use client";

import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cultureApi } from "@/lib/culture/client";
import type { CultureInvitationDetail } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { text } from "@/src/constants/text";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import {
  culturePageStackClass,
  CultureBackLink,
  CultureBrandLink,
  CultureCard,
  CultureInvitationStatusBadge,
  CultureSection,
} from "./ui";

function categoryLabel(category: string) {
  return category === "general" ? "General survey" : "Applicant survey";
}

export function CultureInvitationDetailPanel({ id }: { id: string }) {
  const [invitation, setInvitation] = useState<CultureInvitationDetail | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    cultureApi<CultureInvitationDetail>(`/api/culture/invitations/${id}`).then(setInvitation);
  }, [id]);

  async function copyUrl(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!invitation) {
    return <div className="xxii-card xxii-skeleton h-48 rounded-lg" />;
  }

  const headline = invitation.email ?? "Invitation (no email)";
  const subtitle = [invitation.externalId, categoryLabel(invitation.category)]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={culturePageStackClass}>
      <CultureBackLink href="/culture/invitations">{text.culture.backInvitations}</CultureBackLink>

      <CultureCard className="p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight">{headline}</h2>
            {subtitle ? <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          <CultureInvitationStatusBadge status={invitation.status} />
        </div>
      </CultureCard>

      <CultureSection title="Survey link">
        <div className="flex flex-wrap items-center gap-2">
          <CultureBrandLink href={invitation.surveyUrl} className="break-all text-sm">
            {invitation.surveyUrl}
          </CultureBrandLink>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => void copyUrl(invitation.surveyUrl)}
            aria-label="Copy link"
          >
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        {copied ? <p className="mt-2 text-xs text-[var(--xxii-good)]">Copied</p> : null}
        {invitation.message ? (
          <p className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground">{invitation.message}</p>
        ) : null}
      </CultureSection>

      <CultureSection title={text.culture.invitationInfoSection}>
        <CultureDetailGrid>
          <CultureDetailRow label="Invitation ID" value={invitation.id} mono />
          <CultureDetailRow label="External ID" value={invitation.externalId} />
          <CultureDetailRow label="Email" value={invitation.email} />
          <CultureDetailRow label="Category" value={categoryLabel(invitation.category)} />
          <CultureDetailRow label="Status" value={invitation.status} />
          <CultureDetailRow
            label="Language"
            value={invitation.language === "en" ? "English" : invitation.language}
          />
          <CultureDetailRow label="Expires" value={formatCultureDate(invitation.expiresAt)} />
          <CultureDetailRow label="Created" value={formatCultureDate(invitation.createdAt)} />
          <CultureDetailRow label="Token" value={invitation.token} mono />
          <CultureDetailRow label="Linked survey">
            {invitation.linkedSurveyId ? (
              <CultureBrandLink
                href={`/culture/surveys/${invitation.linkedSurveyId}`}
                className="text-sm sm:text-right"
              >
                {invitation.linkedSurveyStatus === "complete"
                  ? "View completed survey"
                  : `Survey (${invitation.linkedSurveyStatus})`}
              </CultureBrandLink>
            ) : (
              <span className="text-sm text-muted-foreground sm:text-right">—</span>
            )}
          </CultureDetailRow>
          <CultureDetailRow label="Position">
            {invitation.positionId ? (
              <CultureBrandLink
                href={`/culture/positions/${invitation.positionId}`}
                className="text-sm sm:text-right"
              >
                {invitation.positionTitle ?? invitation.positionId}
              </CultureBrandLink>
            ) : (
              <span className="text-sm text-muted-foreground sm:text-right">—</span>
            )}
          </CultureDetailRow>
        </CultureDetailGrid>
      </CultureSection>
    </div>
  );
}