"use client";

import { useEffect, useId, useState } from "react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { text } from "@/src/constants/text";
import { publicConsentCopy } from "@/lib/culture/brand";

type ConsentCopy = ReturnType<typeof publicConsentCopy>;

export function CultureSurveyConsent({
  onNext,
  busy,
  copy,
}: {
  onNext: () => void;
  busy?: boolean;
  copy?: ConsentCopy;
}) {
  const resolved = copy ?? text.culture.publicSurveyConsent;
  const [agreed, setAgreed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const termsTitleId = useId();

  useEffect(() => {
    if (!termsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTermsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [termsOpen]);

  return (
    <div className="mt-6 space-y-4 text-sm leading-relaxed text-foreground">
      <h2 className="text-base font-semibold">{resolved.title}</h2>
      <p>{resolved.intro}</p>
      <div>
        <p className="font-medium">{resolved.bulletLead}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {resolved.bullets.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <p>{resolved.timing}</p>
      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-muted/15 p-3">
        <input
          type="checkbox"
          className="mt-0.5 rounded border-input"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>
          {resolved.consentBefore}{" "}
          <button
            type="button"
            className="font-medium text-[var(--xxii-blue)] underline underline-offset-2"
            onClick={(e) => {
              e.preventDefault();
              setTermsOpen(true);
            }}
          >
            {resolved.termsLink}
          </button>
        </span>
      </label>
      <div className="flex justify-end pt-2">
        <Button
          type="button"
          size="lg"
          disabled={!agreed || busy}
          onClick={onNext}
        >
          {busy ? resolved.nextBusy : resolved.nextPage}
        </Button>
      </div>

      {termsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="presentation"
          onClick={() => setTermsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={termsTitleId}
            className={clsx(
              "max-h-[min(85vh,40rem)] w-full max-w-lg overflow-y-auto rounded-lg border border-border",
              "bg-card p-6 text-sm leading-relaxed text-foreground shadow-lg",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id={termsTitleId} className="text-base font-semibold">
              {resolved.termsTitle}
            </h3>
            <div className="mt-4 space-y-3">
              {resolved.termsParagraphs.map((p) => (
                <p key={p.slice(0, 48)}>{p}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="button" variant="outline" onClick={() => setTermsOpen(false)}>
                {resolved.termsClose}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}