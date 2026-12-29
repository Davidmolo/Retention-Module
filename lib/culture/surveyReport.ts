import { getPool } from "@/lib/db";
import { buildSurveyPdf } from "./surveyPdf";
import { getPosition, getSurvey } from "./store";
import { loadSurveyReportMeta } from "./surveyReportMeta";
import { text } from "@/src/constants/text";
import { narrativeForSession } from "./wordSummary/narrativeStore";

export async function buildSurveyPdfForSession(id: string): Promise<Buffer> {
  const session = await getSurvey(id);
  if (!session || session.status !== "complete") {
    throw Object.assign(new Error("Survey not found"), { status: 404 });
  }
  const pool = getPool();
  const meta = await loadSurveyReportMeta(pool, {
    id: session.id,
    external_id: session.externalId,
    company_id: session.companyId,
    invitation_id: session.invitationId,
    position_ids_json: session.positionIds,
  });
  const name = [session.firstName, session.lastName].filter(Boolean).join(" ");
  const matches: { positionTitle: string; matchPercent: number }[] = [];
  for (const m of session.matches) {
    const pos = await getPosition(m.positionId);
    matches.push({
      positionTitle: pos?.title ?? m.positionId,
      matchPercent: m.matchPercent,
    });
  }

  const narrative = await narrativeForSession({
    ...session,
    narrativeStatus: session.narrativeStatus ?? null,
  });

  const pending =
    !narrative &&
    (session.narrativeStatus === "pending" || session.narrativeStatus === "generating");
  const pendingPara = text.culture.surveyReport.pdfSummaryPendingParagraph;

  return buildSurveyPdf({
    name,
    email: session.email,
    phone: session.phone,
    jobTitle: session.jobTitle,
    completedAt: session.completedAt,
    patternLabel: session.patternLabel,
    patternKey: session.patternKey,
    jobPatternLabel: session.jobPatternLabel,
    jobPatternKey: session.jobPatternKey,
    traitScores: session.traitScores,
    jobScores: session.jobScores,
    traitArrow: session.traitArrow,
    jobArrow: session.jobArrow,
    hasResume: session.hasResume,
    meta,
    matches,
    traitsSummaryParagraphs: pending ? [pendingPara] : narrative?.traitsSummary,
    jobBehaviorSummaryParagraphs: pending ? [pendingPara] : narrative?.jobBehaviorSummary,
    section1WordIds: session.section1WordIds,
    section2WordIds: session.section2WordIds,
  });
}