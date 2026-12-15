"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cultureApi, cultureUpload } from "@/lib/culture/client";
import type { CultureCompanyOption } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { CultureBrandLogo } from "@/components/culture/CultureBrandLogo";

export function CultureSurveyBrandingPanel() {
  const [companies, setCompanies] = useState<CultureCompanyOption[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { name: string; legalName: string }>>(
    {},
  );
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [savingSlug, setSavingSlug] = useState("");
  const [logoSlug, setLogoSlug] = useState("");
  const [logoRev, setLogoRev] = useState(0);

  function load() {
    cultureApi<{ items: CultureCompanyOption[] }>("/api/culture/companies")
      .then((d) => {
        setCompanies(d.items);
        setDrafts(
          Object.fromEntries(
            d.items.map((c) => [
              c.slug,
              { name: c.name, legalName: c.legalName },
            ]),
          ),
        );
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Could not load companies"));
  }

  useEffect(() => {
    load();
  }, []);

  async function saveNames(slug: string) {
    const draft = drafts[slug];
    if (!draft) return;
    setSavingSlug(slug);
    setErr("");
    setMsg("");
    try {
      await cultureApi(`/api/culture/companies/${slug}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: draft.name,
          legalName: draft.legalName,
        }),
      });
      setMsg(text.culture.settingsBrandingSaved);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingSlug("");
    }
  }

  async function uploadLogo(slug: string, file: File | null) {
    if (!file) return;
    setLogoSlug(slug);
    setErr("");
    setMsg("");
    try {
      await cultureUpload(`/api/culture/companies/${slug}/logo`, file);
      setMsg(text.culture.settingsBrandingLogoSaved);
      setLogoRev((n) => n + 1);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setLogoSlug("");
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-6 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-card-foreground">
          {text.culture.settingsBrandingTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {text.culture.settingsBrandingSubtitle}
        </p>
      </div>

      {err ? <p className="text-sm text-destructive">{err}</p> : null}
      {msg ? <p className="text-sm text-green-600">{msg}</p> : null}

      <ul className="space-y-6">
        {companies.map((c) => {
          const draft = drafts[c.slug] ?? { name: c.name, legalName: c.legalName };
          return (
            <li
              key={c.id}
              className="space-y-4 rounded-lg border border-border p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {c.slug}
              </p>
              <div className="flex flex-wrap items-start gap-4">
                <CultureBrandLogo
                  key={`${c.slug}-${logoRev}`}
                  slug={c.slug}
                  logoPath={c.logoPath}
                  name={c.name}
                  bust={logoRev || undefined}
                />
                <label className="block text-sm">
                  <span className="text-xs font-medium text-muted-foreground">
                    {text.culture.settingsBrandingLogoLabel}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="mt-1 block text-sm"
                    disabled={logoSlug === c.slug}
                    onChange={(e) => uploadLogo(c.slug, e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
              <label className="block text-sm">
                <span className="text-xs font-medium text-muted-foreground">
                  {text.culture.settingsBrandingDisplayName}
                </span>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-foreground"
                  value={draft.name}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [c.slug]: { ...draft, name: e.target.value },
                    }))
                  }
                />
              </label>
              <label className="block text-sm">
                <span className="text-xs font-medium text-muted-foreground">
                  {text.culture.settingsBrandingLegalName}
                </span>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-foreground"
                  value={draft.legalName}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [c.slug]: { ...draft, legalName: e.target.value },
                    }))
                  }
                />
                <span className="mt-1 block text-xs text-muted-foreground">
                  {text.culture.settingsBrandingLegalHint}
                </span>
              </label>
              <Button
                type="button"
                size="sm"
                disabled={savingSlug === c.slug}
                onClick={() => saveNames(c.slug)}
              >
                {savingSlug === c.slug
                  ? text.culture.settingsBrandingSaving
                  : text.culture.settingsBrandingSave}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}