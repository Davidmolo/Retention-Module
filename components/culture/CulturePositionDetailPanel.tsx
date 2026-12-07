"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cultureApi } from "@/lib/culture/client";
import { cultureApplicantApplyUrl } from "@/lib/culture/publicLinks";
import type { CulturePosition, IdealProfile, PositionStatus } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { idealPatternLabel } from "@/lib/culture/idealDisplay";
import { text } from "@/src/constants/text";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import { IdealProfileForm } from "./IdealProfileForm";
import { IdealTraitSparkline } from "./TraitChart";
import {
  cultureFieldClass,
  culturePageStackClass,
  CultureBackLink,
  CultureCard,
  CultureSection,
  CultureStatusBadge,
} from "./ui";

type Applicant = {
  surveyId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  patternLabel: string | null;
  matchPercent: number;
  completedAt: string | null;
  hasResume: boolean;
  documentsReceived: boolean;
  ciReportUrl: string | null;
};

function ApplicantDocs({ applicant }: { applicant: Applicant }) {
  if (applicant.hasResume) {
    return (
      <a
        href={`/api/culture/surveys/${applicant.surveyId}/resume`}
        className="text-xs font-medium text-[var(--xxii-blue)] hover:underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        Resume
      </a>
    );
  }
  if (applicant.ciReportUrl) {
    return (
      <a
        href={applicant.ciReportUrl}
        className="text-xs font-medium text-[var(--xxii-blue)] hover:underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        CI report
      </a>
    );
  }
  if (applicant.documentsReceived) {
    return <span className="text-xs text-muted-foreground">CI documents</span>;
  }
  return null;
}

export function CulturePositionDetailPanel({ id }: { id: string }) {
  const router = useRouter();
  const [position, setPosition] = useState<CulturePosition | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<PositionStatus>("open");
  const [ideal, setIdeal] = useState<IdealProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function load() {
    cultureApi<CulturePosition>(`/api/culture/positions/${id}`).then((p) => {
      setPosition(p);
      setTitle(p.title);
      setDescription(p.description);
      setStatus(p.status);
      setIdeal(p.idealProfile);
    });
    cultureApi<{ applicants: Applicant[] }>(
      `/api/culture/positions/${id}/applicants`,
    ).then((d) => setApplicants(d.applicants));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function save() {
    if (!ideal) return;
    setSaving(true);
    try {
      const updated = await cultureApi<CulturePosition>(`/api/culture/positions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ title, description, status, idealProfile: ideal }),
      });
      setPosition(updated);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(text.culture.deletePositionConfirm)) return;
    setDeleting(true);
    try {
      await cultureApi(`/api/culture/positions/${id}`, { method: "DELETE" });
      router.push("/culture/positions");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  if (!position || !ideal) {
    return <div className="xxii-card xxii-skeleton h-56 rounded-lg" />;
  }

  const companySlug = process.env.NEXT_PUBLIC_CULTURE_COMPANY_SLUG?.trim() || "xxii-century";
  const applyUrl = cultureApplicantApplyUrl(companySlug, position.slug);

  return (
    <div className={culturePageStackClass}>
      <CultureBackLink href="/culture/positions">← Back to positions</CultureBackLink>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing ? (
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={saving} onClick={() => void save()}>
              {saving ? "Saving…" : "Save position"}
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              Edit position
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={() => void remove()}
            >
              {deleting ? "Deleting…" : text.culture.deletePosition}
            </Button>
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CultureCard className="p-4 sm:p-5">
          {editing ? (
            <div className="space-y-3">
              <label className="block text-sm">
                <span className="text-xs font-medium text-muted-foreground">Title</span>
                <input
                  className={cultureFieldClass + " mt-1"}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="text-xs font-medium text-muted-foreground">Description</span>
                <textarea
                  className={cultureFieldClass + " mt-1 min-h-[80px] resize-y"}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="text-xs font-medium text-muted-foreground">Status</span>
                <select
                  className={cultureFieldClass + " mt-1"}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PositionStatus)}
                >
                  <option value="open">open</option>
                  <option value="new">new</option>
                  <option value="closed">closed</option>
                </select>
              </label>
              <IdealProfileForm value={ideal} onChange={setIdeal} />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold tracking-tight">{position.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[position.externalId, `Ideal: ${idealPatternLabel(position.idealProfile)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <CultureStatusBadge status={position.status} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {position.description || "No description yet."}
              </p>
              <label className="mt-5 block text-xs font-medium text-muted-foreground">
                Public apply URL
              </label>
              <input
                readOnly
                className={cultureFieldClass + " mt-1 font-mono text-xs"}
                value={applyUrl}
              />
            </>
          )}
        </CultureCard>
        <IdealTraitSparkline ideal={editing ? ideal : position.idealProfile} />
      </div>

      <CultureSection title={text.culture.positionInfoSection}>
        <CultureDetailGrid>
          <CultureDetailRow label="Position ID" value={position.id} mono />
          <CultureDetailRow label="External ID" value={position.externalId} />
          <CultureDetailRow label="Status" value={position.status} />
          <CultureDetailRow
            label="Ideal pattern"
            value={idealPatternLabel(position.idealProfile)}
          />
          <CultureDetailRow label="Created" value={formatCultureDate(position.createdAt)} />
          <CultureDetailRow label="Modified" value={formatCultureDate(position.updatedAt)} />
        </CultureDetailGrid>
      </CultureSection>

      <CultureSection title="Applicants by match %">
        {applicants.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed applicants yet.</p>
        ) : (
          <ul className="-mx-4 -mb-4 divide-y divide-border sm:-mx-5 sm:-mb-5">
            {applicants.map((a) => (
              <li
                key={a.surveyId}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/culture/surveys/${a.surveyId}`}
                    className="font-semibold text-[var(--xxii-blue)] hover:underline"
                  >
                    {[a.firstName, a.lastName].filter(Boolean).join(" ") || "Applicant"}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[
                      a.email,
                      a.patternLabel,
                      a.completedAt ? formatCultureDate(a.completedAt) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    Survey {a.surveyId}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-lg font-semibold tabular-nums text-[var(--xxii-blue)]">
                    {a.matchPercent}%
                  </span>
                  <ApplicantDocs applicant={a} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CultureSection>
    </div>
  );
}