"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import type { InvitationCategory, TraitScores } from "@/lib/culture/types";
import { Button } from "@/components/ui/button";
import { cultureApi, cultureUpload } from "@/lib/culture/client";
import { cultureFieldClass, CultureCard } from "./ui";
import { CultureSurveyConsent } from "./CultureSurveyConsent";
import { CultureSurveyPublicResult } from "./CultureSurveyPublicResult";
import { text } from "@/src/constants/text";

type Word = { id: string; label: string };
type Step = "intro" | "consent" | "words1" | "words2" | "done";

type PublicSurveyResult = {
  patternLabel: string;
  jobPatternLabel?: string | null;
  traitScores: TraitScores;
  jobScores: TraitScores;
  traitArrow?: number | null;
  jobArrow?: number | null;
};

type WordCtx = {
  wordLayout?: "ci-columns";
  wordColumnsTraits?: Word[][];
  wordColumnsJob?: Word[][];
  wordBankTraits?: Word[];
  wordBankJob?: Word[];
  wordBank?: Word[];
};

function surveyWordUi(ctx: WordCtx) {
  if (ctx.wordLayout === "ci-columns" && ctx.wordColumnsTraits?.length) {
    return {
      layout: "ci-columns" as const,
      traits: ctx.wordColumnsTraits,
      job: ctx.wordColumnsJob ?? ctx.wordColumnsTraits,
    };
  }
  const traits =
    ctx.wordBankTraits?.length ? ctx.wordBankTraits : (ctx.wordBank ?? []);
  const job = ctx.wordBankJob?.length ? ctx.wordBankJob : traits;
  return { layout: "wrap" as const, traits, job };
}

export function InviteCultureSurvey({ token }: { token: string }) {
  const [ctx, setCtx] = useState<
    WordCtx & {
      category: InvitationCategory;
      positions: { id: string; title: string }[];
      email: string | null;
      positionId: string | null;
    }
  | null>(null);
  const [step, setStep] = useState<Step>("intro");
  const [sessionId, setSessionId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [positionIds, setPositionIds] = useState<string[]>([]);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [s1, setS1] = useState<string[]>([]);
  const [s2, setS2] = useState<string[]>([]);
  const [surveyResult, setSurveyResult] = useState<PublicSurveyResult | null>(null);

  useEffect(() => {
    cultureApi<typeof ctx>(`/api/culture/hire/${token}`)
      .then((data) => {
        setCtx(data);
        if (data?.email) setEmail(data.email);
        if (data?.positionId) setPositionIds([data.positionId]);
      })
      .catch(console.error);
  }, [token]);

  function toggle(list: string[], id: string, set: (v: string[]) => void) {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  if (!ctx) {
    return <div className="xxii-card xxii-skeleton h-48 w-full rounded-lg" />;
  }

  const wordUi = surveyWordUi(ctx);
  const showResume = ctx.category === "applicant";
  const pickPositions =
    ctx.category === "applicant" && ctx.positions.length > 1;

  return (
    <WordSurveyBody
      step={step}
      setStep={setStep}
      wordUi={wordUi}
      positions={ctx.positions}
      showResume={showResume}
      pickPositions={pickPositions}
      resumeFile={resumeFile}
      setResumeFile={setResumeFile}
      firstName={firstName}
      setFirstName={setFirstName}
      lastName={lastName}
      setLastName={setLastName}
      email={email}
      setEmail={setEmail}
      phone={phone}
      setPhone={setPhone}
      birthMonth={birthMonth}
      setBirthMonth={setBirthMonth}
      birthDay={birthDay}
      setBirthDay={setBirthDay}
      jobTitle={jobTitle}
      setJobTitle={setJobTitle}
      showJobTitle={showResume}
      positionIds={positionIds}
      setPositionIds={setPositionIds}
      s1={s1}
      setS1={setS1}
      s2={s2}
      setS2={setS2}
      surveyResult={surveyResult}
      subtitle={
        ctx.category === "general"
          ? "General culture survey — not tied to a specific job posting."
          : "Applicant survey — role fit may be evaluated against open positions."
      }
      onStart={async () => {
        const res = await cultureApi<{ sessionId: string }>(
          `/api/culture/hire/${token}/start`,
          {
            method: "POST",
            body: JSON.stringify({
              firstName,
              lastName,
              email,
              phone: phone || undefined,
              birthMonth: birthMonth ? Number(birthMonth) : undefined,
              birthDay: birthDay ? Number(birthDay) : undefined,
              jobTitle: jobTitle || undefined,
              positionIds,
            }),
          },
        );
        setSessionId(res.sessionId);
        if (showResume && resumeFile) {
          await cultureUpload(
            `/api/culture/hire/${token}/sessions/${res.sessionId}/resume`,
            resumeFile,
          );
        }
        setStep("words1");
      }}
      onSubmit={async () => {
        const res = await cultureApi<PublicSurveyResult>(
          `/api/culture/hire/${token}/sessions/${sessionId}/submit`,
          {
            method: "POST",
            body: JSON.stringify({ section1WordIds: s1, section2WordIds: s2 }),
          },
        );
        setSurveyResult(res);
        setStep("done");
      }}
      toggle={toggle}
    />
  );
}

export function ApplyCultureSurvey({
  companySlug,
  positionSlug,
  mode = "applicant",
}: {
  companySlug: string;
  positionSlug?: string;
  mode?: "applicant" | "general";
}) {
  const base = positionSlug
    ? `/api/culture/apply/${companySlug}/${positionSlug}`
    : `/api/culture/apply/${companySlug}`;
  const startPath = positionSlug
    ? `${base}/start`
    : `/api/culture/apply/${companySlug}/start`;

  const [ctx, setCtx] = useState<
    WordCtx & {
      companyName: string;
      positions: { id: string; title: string }[];
      selectedPosition: { id: string } | null;
    }
  | null>(null);
  const [step, setStep] = useState<Step>("intro");
  const [sessionId, setSessionId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [positionIds, setPositionIds] = useState<string[]>([]);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [s1, setS1] = useState<string[]>([]);
  const [s2, setS2] = useState<string[]>([]);
  const [surveyResult, setSurveyResult] = useState<PublicSurveyResult | null>(null);

  useEffect(() => {
    cultureApi<typeof ctx>(base)
      .then((data) => {
        setCtx(data);
        if (mode === "applicant" && data?.selectedPosition) {
          setPositionIds([data.selectedPosition.id]);
        }
      })
      .catch(console.error);
  }, [base, mode]);

  function toggle(list: string[], id: string, set: (v: string[]) => void) {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  if (!ctx) {
    return <div className="xxii-card xxii-skeleton h-48 w-full rounded-lg" />;
  }

  const wordUi = surveyWordUi(ctx);
  const showResume = mode === "applicant";
  const pickPositions =
    !positionSlug &&
    ctx.positions.length > 0 &&
    (mode === "general" ? ctx.positions.length >= 1 : ctx.positions.length > 1);

  return (
    <WordSurveyBody
      step={step}
      setStep={setStep}
      wordUi={wordUi}
      positions={ctx.positions}
      showResume={showResume}
      pickPositions={pickPositions}
      resumeFile={resumeFile}
      setResumeFile={setResumeFile}
      firstName={firstName}
      setFirstName={setFirstName}
      lastName={lastName}
      setLastName={setLastName}
      email={email}
      setEmail={setEmail}
      phone={phone}
      setPhone={setPhone}
      birthMonth={birthMonth}
      setBirthMonth={setBirthMonth}
      birthDay={birthDay}
      setBirthDay={setBirthDay}
      jobTitle={jobTitle}
      setJobTitle={setJobTitle}
      showJobTitle={mode === "applicant"}
      positionIds={positionIds}
      setPositionIds={setPositionIds}
      s1={s1}
      setS1={setS1}
      s2={s2}
      setS2={setS2}
      surveyResult={surveyResult}
      header={
        <p className="mb-4 text-sm font-medium text-muted-foreground">{ctx.companyName}</p>
      }
      subtitle={
        mode === "general"
          ? "Share your work style — positions are optional."
          : "Apply and complete the culture survey for open roles."
      }
      onStart={async () => {
        const res = await cultureApi<{ sessionId: string }>(startPath, {
          method: "POST",
          body: JSON.stringify({
            firstName,
            lastName,
            email,
            phone: phone || undefined,
            birthMonth: birthMonth ? Number(birthMonth) : undefined,
            birthDay: birthDay ? Number(birthDay) : undefined,
            jobTitle: jobTitle || undefined,
            positionIds,
          }),
        });
        setSessionId(res.sessionId);
        if (showResume && resumeFile) {
          await cultureUpload(
            `/api/culture/apply/${companySlug}/sessions/${res.sessionId}/resume`,
            resumeFile,
          );
        }
        setStep("words1");
      }}
      onSubmit={async () => {
        const res = await cultureApi<PublicSurveyResult>(
          `/api/culture/apply/${companySlug}/sessions/${sessionId}/submit`,
          {
            method: "POST",
            body: JSON.stringify({ section1WordIds: s1, section2WordIds: s2 }),
          },
        );
        setSurveyResult(res);
        setStep("done");
      }}
      toggle={toggle}
    />
  );
}

function WordSurveyBody(props: {
  step: Step;
  setStep: (s: Step) => void;
  wordUi:
    | { layout: "ci-columns"; traits: Word[][]; job: Word[][] }
    | { layout: "wrap"; traits: Word[]; job: Word[] };
  positions: { id: string; title: string }[];
  showResume: boolean;
  pickPositions: boolean;
  resumeFile: File | null;
  setResumeFile: (f: File | null) => void;
  firstName: string;
  setFirstName: (v: string) => void;
  lastName: string;
  setLastName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  birthMonth: string;
  setBirthMonth: (v: string) => void;
  birthDay: string;
  setBirthDay: (v: string) => void;
  jobTitle: string;
  setJobTitle: (v: string) => void;
  showJobTitle: boolean;
  positionIds: string[];
  setPositionIds: (v: string[]) => void;
  s1: string[];
  setS1: (v: string[]) => void;
  s2: string[];
  setS2: (v: string[]) => void;
  surveyResult: PublicSurveyResult | null;
  header?: React.ReactNode;
  subtitle?: string;
  onStart: () => Promise<void>;
  onSubmit: () => Promise<void>;
  toggle: (
    list: string[],
    id: string,
    set: (v: string[]) => void,
  ) => void;
}) {
  const {
    step,
    wordUi,
    showResume,
    pickPositions,
    resumeFile,
    setResumeFile,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    email,
    setEmail,
    phone,
    setPhone,
    birthMonth,
    setBirthMonth,
    birthDay,
    setBirthDay,
    jobTitle,
    setJobTitle,
    showJobTitle,
    positionIds,
    setPositionIds,
    positions,
    s1,
    setS1,
    s2,
    setS2,
    surveyResult,
    header,
    subtitle,
    onStart,
    onSubmit,
    toggle,
    setStep,
  } = props;

  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [introError, setIntroError] = useState("");
  const [consentError, setConsentError] = useState("");
  const [submitError, setSubmitError] = useState("");

  function validateIntro(): boolean {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!firstName.trim()) {
      setIntroError("First name is required.");
      return false;
    }
    if (!lastName.trim()) {
      setIntroError("Last name is required.");
      return false;
    }
    if (!emailOk) {
      setIntroError("A valid email is required.");
      return false;
    }
    if (!birthMonth) {
      setIntroError("Birth month is required.");
      return false;
    }
    if (!birthDay) {
      setIntroError("Birth day is required.");
      return false;
    }
    setIntroError("");
    return true;
  }

  function goToConsent() {
    if (!validateIntro()) return;
    setConsentError("");
    setStep("consent");
  }

  async function handleStart() {
    setConsentError("");
    setStarting(true);
    try {
      await onStart();
    } catch (e) {
      setConsentError(e instanceof Error ? e.message : "Could not start survey. Try again.");
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmit() {
    setSubmitError("");
    setSubmitting(true);
    try {
      await onSubmit();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Submit failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const wordStep = step === "words1" || step === "words2";
  const wideCard = wordStep || step === "consent" || step === "done";

  return (
    <CultureCard
      className={clsx(
        "w-full p-6 sm:p-8",
        wideCard ? "overflow-visible" : "mx-auto max-w-lg",
        step === "consent" && "mx-auto max-w-2xl",
      )}
    >
      {header}
      {step !== "consent" ? (
        <>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            Culture survey
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {subtitle ??
              "Select words that describe you. There are no right or wrong answers."}
          </p>
        </>
      ) : null}
      {step === "intro" && (
        <div className="mt-6 space-y-3">
          <label className="block text-sm">
            <span className="text-xs font-medium text-muted-foreground">
              First name <span className="text-destructive">*</span>
            </span>
            <input
              className={clsx(cultureFieldClass, "mt-1")}
              required
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs font-medium text-muted-foreground">
              Last name <span className="text-destructive">*</span>
            </span>
            <input
              className={clsx(cultureFieldClass, "mt-1")}
              required
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs font-medium text-muted-foreground">
              Email <span className="text-destructive">*</span>
            </span>
            <input
              className={clsx(cultureFieldClass, "mt-1")}
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <input
            className={cultureFieldClass}
            placeholder="Phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-xs font-medium text-muted-foreground">
                Birth month <span className="text-destructive">*</span>
              </span>
              <select
                className={clsx(cultureFieldClass, "mt-1")}
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
              >
                <option value="">—</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={String(i + 1)}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-xs font-medium text-muted-foreground">
                Birth day <span className="text-destructive">*</span>
              </span>
              <select
                className={clsx(cultureFieldClass, "mt-1")}
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
              >
                <option value="">—</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i + 1} value={String(i + 1)}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {showJobTitle ? (
            <input
              className={cultureFieldClass}
              placeholder="Current job title (optional)"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          ) : null}
          {pickPositions && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3 text-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Positions (optional)
              </p>
              {positions.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    className="rounded border-input"
                    checked={positionIds.includes(p.id)}
                    onChange={() => toggle(positionIds, p.id, setPositionIds)}
                  />
                  {p.title}
                </label>
              ))}
            </div>
          )}
          {showResume && (
            <label className="block text-sm">
              <span className="text-xs font-medium text-muted-foreground">
                Resume (optional, PDF or Word)
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf"
                className="mt-1 block w-full text-sm"
                onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)}
              />
              {resumeFile ? (
                <span className="mt-1 text-xs text-muted-foreground">{resumeFile.name}</span>
              ) : null}
            </label>
          )}
          {introError ? (
            <p className="text-sm text-destructive" role="alert">
              {introError}
            </p>
          ) : null}
          <div className="flex justify-end pt-1">
            <Button type="button" size="lg" onClick={goToConsent}>
              Continue
            </Button>
          </div>
        </div>
      )}
      {step === "consent" && (
        <>
          {consentError ? (
            <p className="mt-4 text-sm text-destructive" role="alert">
              {consentError}
            </p>
          ) : null}
          <CultureSurveyConsent
            busy={starting}
            onNext={() => void handleStart()}
          />
        </>
      )}
      {step === "words1" && (
        <WordSection
          title="Describe Who You Are"
          directions="Read down each column and check every word that describes you."
          layout={wordUi.layout}
          words={wordUi.traits}
          selected={s1}
          onToggle={(id) => toggle(s1, id, setS1)}
          onNext={() => setStep("words2")}
        />
      )}
      {step === "words2" && (
        <WordSection
          title="Describe How You Should Behave at Work"
          directions="Read down each column and check those words that describe how you must behave to be successful."
          layout={wordUi.layout}
          words={wordUi.job}
          selected={s2}
          onToggle={(id) => toggle(s2, id, setS2)}
          onNext={() => void handleSubmit()}
          nextLabel={submitting ? "Submitting…" : "Submit"}
          nextDisabled={submitting}
          footer={
            submitError ? (
              <p className="text-sm text-destructive" role="alert">
                {submitError}
              </p>
            ) : null
          }
        />
      )}
      {step === "done" && surveyResult ? (
        <CultureSurveyPublicResult
          patternLabel={surveyResult.patternLabel}
          jobPatternLabel={surveyResult.jobPatternLabel}
          traitScores={surveyResult.traitScores}
          jobScores={surveyResult.jobScores}
          traitArrow={surveyResult.traitArrow}
          jobArrow={surveyResult.jobArrow}
        />
      ) : null}
    </CultureCard>
  );
}

function wordBtnClass(on: boolean) {
  return clsx(
    "min-h-9 w-full rounded-md border px-2 py-1.5 text-left text-[11px] leading-snug transition sm:min-h-10 sm:px-2.5 sm:text-xs",
    on
      ? "border-[var(--xxii-blue)] bg-[var(--xxii-blue)] text-white"
      : "border-border bg-background hover:border-[var(--xxii-blue)]/40",
  );
}

function ciWordBtnClass(on: boolean) {
  return clsx(
    "w-full min-w-0 rounded border px-0.5 py-0.5 text-center text-[11px] leading-tight [overflow-wrap:anywhere] transition sm:px-1 sm:py-1 sm:text-xs",
    on
      ? "border-[var(--xxii-blue)] bg-[var(--xxii-blue)] text-white"
      : "border-border bg-background hover:border-[var(--xxii-blue)]/40",
  );
}

function WordSection({
  title,
  directions,
  layout,
  words,
  selected,
  onToggle,
  onNext,
  nextLabel = "Next",
  nextDisabled = false,
  footer,
}: {
  title: string;
  directions: string;
  layout: "ci-columns" | "wrap";
  words: Word[] | Word[][];
  selected: string[];
  onToggle: (id: string) => void;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  footer?: React.ReactNode;
}) {
  const selectedSet = new Set(selected);
  const ciCols = layout === "ci-columns" ? (words as Word[][]) : null;

  return (
    <div className="mt-6">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{directions}</p>
      {layout === "ci-columns" ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          {text.culture.publicSurveyWordHint}
        </p>
      ) : null}
      {layout === "ci-columns" && ciCols ? (
        <div className="mt-2 grid w-full grid-cols-9 gap-x-0.5 gap-y-1 sm:gap-x-1">
          {ciCols.map((col, ci) => (
            <div key={ci} className="flex min-w-0 flex-col gap-0.5 sm:gap-1">
              {col.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onToggle(w.id)}
                  className={ciWordBtnClass(selectedSet.has(w.id))}
                >
                  {w.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {(words as Word[]).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onToggle(w.id)}
              className={clsx(wordBtnClass(selectedSet.has(w.id)), "rounded-full px-3.5 py-1.5")}
            >
              {w.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-8 flex flex-col items-end gap-2">
        {footer}
        <Button type="button" size="lg" disabled={nextDisabled} onClick={onNext}>
          {nextLabel}
        </Button>
      </div>
    </div>
  );
}