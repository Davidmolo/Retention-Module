import { buildSurveyPdf } from "./surveyPdf";
import { getPosition, getSurvey } from "./store";

export async function buildSurveyPdfForSession(id: string): Promise<Buffer> {
  const session = await getSurvey(id);
  if (!session || session.status !== "complete") {
    throw Object.assign(new Error("Survey not found"), { status: 404 });
  }
  const name = [session.firstName, session.lastName].filter(Boolean).join(" ");
  const matches: { positionTitle: string; matchPercent: number }[] = [];
  for (const m of session.matches) {
    const pos = await getPosition(m.positionId);
    matches.push({
      positionTitle: pos?.title ?? m.positionId,
      matchPercent: m.matchPercent,
    });
  }
  return buildSurveyPdf({
    name,
    email: session.email,
    patternLabel: session.patternLabel,
    jobPatternLabel: session.jobPatternLabel,
    traitScores: session.traitScores,
    jobScores: session.jobScores,
    traitArrow: session.traitArrow,
    jobArrow: session.jobArrow,
    matches,
  });
}