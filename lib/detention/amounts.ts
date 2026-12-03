/** Policy / theoretical detention $ (email or recalc from time × rate). */
export function detentionExpectedAmount(
  amount: number | null | undefined,
  billableAmount: number | null | undefined
): number | null {
  if (amount != null && Number.isFinite(amount)) return amount;
  if (billableAmount != null && Number.isFinite(billableAmount))
    return billableAmount;
  return null;
}

/** Manual cash received — only meaningful when status is Paid. */
export function detentionReceivedAmount(
  status: string,
  settledAmount: number | null | undefined
): number | null {
  if (status !== "Paid") return null;
  if (settledAmount == null || !Number.isFinite(settledAmount)) return null;
  return settledAmount;
}

export function isDetentionReceivedAmountValid(
  value: number | null | undefined
): boolean {
  return value != null && Number.isFinite(value);
}

/** Paid claims must have a manually entered received amount. */
export function assertPaidHasReceivedAmount(
  status: string,
  settledAmount: number | null | undefined
): void {
  if (status !== "Paid") return;
  if (!isDetentionReceivedAmountValid(settledAmount)) {
    const err = new Error(
      "Amount received is required when status is Paid."
    );
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
}