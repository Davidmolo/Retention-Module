/** Job EU ÷ survey EU × 100 — same bands as CI analyst guides (e.g. Trail of Bits / Pigment). */
export type CultureEnergyUtilStatus = "healthy" | "stress" | "frustration";

export function cultureEnergyUtilization(
  surveyEu: number | null | undefined,
  jobEu: number | null | undefined,
): { percent: number; status: CultureEnergyUtilStatus } | null {
  if (surveyEu == null || jobEu == null || surveyEu <= 0) return null;
  const percent = Math.round((jobEu / surveyEu) * 100);
  let status: CultureEnergyUtilStatus = "healthy";
  if (percent > 130) status = "stress";
  else if (percent < 70) status = "frustration";
  return { percent, status };
}