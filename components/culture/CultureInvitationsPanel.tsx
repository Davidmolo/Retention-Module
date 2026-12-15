"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cultureApi } from "@/lib/culture/client";
import type {
  CultureCompanyOption,
  CultureInvitationRow,
  CulturePosition,
  InvitationCategory,
} from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { text } from "@/src/constants/text";
import {
  cultureFieldClass,
  culturePageStackClass,
  CultureBrandLink,
  CultureCard,
  CultureEmpty,
  CultureListRow,
  CultureSection,
  CultureInvitationStatusBadge,
} from "./ui";

function CategoryBadge({ category }: { category: InvitationCategory }) {
  const label = category === "general" ? "General" : "Applicant";
  return (
    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {label}
    </span>
  );
}

export function CultureInvitationsPanel() {
  const [items, setItems] = useState<CultureInvitationRow[]>([]);
  const [companies, setCompanies] = useState<CultureCompanyOption[]>([]);
  const [companySlug, setCompanySlug] = useState("");
  const [positions, setPositions] = useState<CulturePosition[]>([]);
  const [category, setCategory] = useState<InvitationCategory>("applicant");
  const [email, setEmail] = useState("");
  const [positionId, setPositionId] = useState("");
  const [message, setMessage] = useState("");
  const [lastUrl, setLastUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  function refresh() {
    cultureApi<{ items: CultureInvitationRow[] }>("/api/culture/invitations")
      .then((d) => setItems(d.items))
      .catch(console.error);
  }

  useEffect(() => {
    refresh();
    cultureApi<{ items: CultureCompanyOption[] }>("/api/culture/companies")
      .then((d) => {
        setCompanies(d.items);
        setCompanySlug((prev) => prev || d.items[0]?.slug || "");
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!companySlug) {
      setPositions([]);
      return;
    }
    const q = `?companySlug=${encodeURIComponent(companySlug)}`;
    cultureApi<{ items: CulturePosition[] }>(`/api/culture/positions${q}`)
      .then((d) => setPositions(d.items))
      .catch(console.error);
    setPositionId("");
  }, [companySlug]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash === "#new") {
      document.getElementById("culture-invite-form")?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  async function copyLink(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await cultureApi<{ surveyUrl: string }>("/api/culture/invitations", {
        method: "POST",
        body: JSON.stringify({
          category,
          email: email || undefined,
          positionId: category === "applicant" ? positionId || undefined : undefined,
          message: message || undefined,
          companySlug: companySlug || undefined,
        }),
      });
      setLastUrl(res.surveyUrl);
      setEmail("");
      setMessage("");
      refresh();
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={culturePageStackClass}>
      <CultureSection title="New invitation">
        <div className="mb-6 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={category === "applicant" ? "default" : "outline"}
            onClick={() => setCategory("applicant")}
          >
            Applicant
          </Button>
          <Button
            type="button"
            size="sm"
            variant={category === "general" ? "default" : "outline"}
            onClick={() => {
              setCategory("general");
              setPositionId("");
            }}
          >
            General survey
          </Button>
        </div>
        <form id="culture-invite-form" onSubmit={send} className="space-y-4 border-t border-border pt-6">
          {companies.length > 0 ? (
            <label className="block text-sm">
              <span className="text-xs font-medium text-muted-foreground">
                {text.culture.invitationsCompanyLabel}
              </span>
              <select
                className={cultureFieldClass + " mt-1"}
                value={companySlug}
                onChange={(e) => setCompanySlug(e.target.value)}
                required
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <input
            className={cultureFieldClass}
            placeholder="Email (optional — link works without it)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {category === "applicant" && (
            <select
              className={cultureFieldClass}
              value={positionId}
              onChange={(e) => setPositionId(e.target.value)}
            >
              <option value="">No specific position</option>
              {positions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
          <textarea
            className={cultureFieldClass + " min-h-[72px] resize-y"}
            placeholder="Optional message included in email"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <Button type="submit" size="lg" disabled={sending}>
            {sending ? "Creating…" : email ? "Create link and email" : "Create survey link"}
          </Button>
          {lastUrl ? (
            <CultureCard className="mt-2 bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">Survey link</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <CultureBrandLink href={lastUrl} className="break-all text-xs">
                  {lastUrl}
                </CultureBrandLink>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={() => void copyLink(lastUrl)}
                  aria-label="Copy link"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              {copied ? (
                <p className="mt-2 text-xs text-[var(--xxii-good)]">Copied</p>
              ) : null}
            </CultureCard>
          ) : null}
        </form>
      </CultureSection>

      {items.length === 0 ? (
        <CultureEmpty message={text.culture.emptyInvitations} />
      ) : (
        <CultureCard>
          <ul>
            {items.map((r) => (
              <CultureListRow key={r.id}>
                <div className="text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/culture/invitations/${r.id}`}
                      className="font-medium text-[var(--xxii-blue)] hover:underline"
                    >
                      {r.email ?? "No email"}
                    </Link>
                    <CategoryBadge category={r.category} />
                    {r.companyName ? (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {r.companyName}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {r.positionTitle ? `Position: ${r.positionTitle} · ` : ""}
                    Created {formatCultureDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <CultureInvitationStatusBadge status={r.status} />
                  <Link
                    href={`/culture/invitations/${r.id}`}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    Details
                  </Link>
                  <CultureBrandLink href={`/hire/s/${r.token}`}>Open link</CultureBrandLink>
                </div>
              </CultureListRow>
            ))}
          </ul>
        </CultureCard>
      )}
    </div>
  );
}