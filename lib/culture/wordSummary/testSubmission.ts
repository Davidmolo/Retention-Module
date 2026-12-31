/** V20 §4.7 — BetaTest / R#T# names are test submissions; live candidates are not. */
export function isTestSubmission(input: {
  firstName?: string | null;
  lastName?: string | null;
  externalId?: string | null;
}): boolean {
  const blob = `${input.firstName ?? ""} ${input.lastName ?? ""} ${input.externalId ?? ""}`;
  return /BetaTest/i.test(blob) || /\bR\d+T\d\b/i.test(blob);
}

export function forceFallbackForTest(isTest: boolean): boolean {
  return isTest && process.env.FORCE_FALLBACK_FOR_TEST === "true";
}
