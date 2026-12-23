/** Not billable customers — skip intake and exclude from reporting (see delete ops). */
const IGNORED_CUSTOMER = /^(internal\s+xxii\s+load|xxii\s+internal\s+load)$/i;

export function isIgnoredDetentionCustomer(
  customer: string | null | undefined
): boolean {
  const name = String(customer || "").trim();
  if (!name) return false;
  return IGNORED_CUSTOMER.test(name);
}