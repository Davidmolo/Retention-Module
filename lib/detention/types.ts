export const DETENTION_STATUSES = [
  "New",
  "Pending POD",
  "Docs Pending",
  "Submitted",
  "Approved",
  "Paid",
  "Denied",
] as const;

export type DetentionStatus = (typeof DETENTION_STATUSES)[number];

/**
 * Open Amount (Mantas): confirmed claims not paid yet.
 * Excludes Denied (can't collect) and early/draft statuses.
 */
export const DETENTION_OPEN_STATUSES = ["Submitted", "Approved"] as const;

/** SQL `IN (...)` list for open-amount / open-count queries. */
export const DETENTION_OPEN_STATUS_SQL = DETENTION_OPEN_STATUSES.map(
  (s) => `'${s}'`
).join(", ");

export type DetentionHistoryEvent = {
  type: string;
  timestamp: string;
  user?: string;
  text?: string;
  field?: string;
  from?: string;
  to?: string;
};

export type DispatcherCompliance =
  | "ok"
  | "missed"
  | "pending"
  | "no_follow_up"
  | "n/a";

export type Detention = {
  id: string;
  customer: string | null;
  customerEmail: string | null;
  dispatcher: string | null;
  dispatcherEmail: string | null;
  loadNumber: string | null;
  shipmentNumber: string | null;
  driverName: string | null;
  driverNumber: string | null;
  truckNumber: string | null;
  stopType: string | null;
  puLocation: string | null;
  puAppt: string | null;
  delLocation: string | null;
  delAppt: string | null;
  arrivalTime: string | null;
  detentionStart: string | null;
  driverDeparture: string | null;
  detentionMins: number | null;
  detentionTimeLabel: string | null;
  ratePerHour: number;
  amount: number | null;
  billableAmount: number | null;
  settledAmount: number | null;
  status: DetentionStatus | string;
  awaitingUs: boolean;
  followUpDate: string | null;
  loadLink: string | null;
  threadUrl: string | null;
  messageId: string | null;
  threadId: string | null;
  calendarEventId: string | null;
  emailDate: string | null;
  lastReplyFrom: string | null;
  lastReplyAt: string | null;
  dispatcherRepliedAt: string | null;
  dispatcherCompliance: DispatcherCompliance | string | null;
  dispatcherComplianceCheckedAt: string | null;
  history: DetentionHistoryEvent[];
  source: string;
  createdAt: string;
  updatedAt: string;
  openRoadDetentionAmount?: number | null;
  openRoadPaidMatch?: boolean | null;
};

export type DetentionPeriodSummary = {
  key: string;
  label: string;
  /** Optional date range subtitle (e.g. Tue–Mon for W##). */
  hint?: string;
  /** True when this row is the in-progress week or month (not closed yet). */
  isCurrent?: boolean;
  submitted: number;
  submittedAmount: number;
  /** Claims that are not Denied. */
  approved: number;
  /** Amount of claims that are not Denied. */
  approvedAmount: number;
  /** Paid claims divided by approved. Denied is left out. */
  collectionRate: number;
  paid: number;
  collectedAmount: number;
  open: number;
  openAmount: number;
  manual: number;
  manualAmount: number;
  /** Not denied and not hand-entered — same pool as Answered + Not answered + N/A. */
  email: number;
  complianceAnswered?: number;
  complianceNotAnswered?: number;
  complianceNa?: number;
  complianceRate?: number;
  complianceFine?: number;
};

export type DetentionPeriodClaim = {
  id: string;
  loadNumber: string | null;
  customer: string | null;
  dispatcher: string | null;
  driverName: string | null;
  amount: number | null;
  status: string;
  paid: boolean;
  loadLink: string | null;
};

export type DetentionRateBar = {
  key: string;
  label: string;
  hint?: string;
  rate: number;
};

export type DetentionDispatcherTrend = {
  months: (DetentionRateBar & { weeks: DetentionRateBar[] })[];
};

/** Submitted vs paid track record per dispatcher (David’s reporting ask). */
export type DetentionDispatcherSummary = {
  dispatcher: string;
  /** Every claim received, including ones later denied. */
  submitted: number;
  submittedAmount: number;
  /**
   * Real detentions. Denied is not a detention (driver stayed overnight,
   * no actual detention). Rate % is paid divided by this count.
   */
  approved: number;
  approvedAmount: number;
  paid: number;
  collectedAmount: number;
  open: number;
  openAmount: number;
  collectionRate: number;
  manual: number;
  manualAmount: number;
  email: number;
};

export type DetentionComplianceItem = {
  id: string;
  customer: string | null;
  loadNumber: string | null;
  /** OpenRoad load page when link or TMS load id is known. */
  loadLink: string | null;
  shipmentNumber: string | null;
  driverName: string | null;
  amount: number | null;
  status: string;
  emailDate: string | null;
  threadUrl: string | null;
  dispatcher: string | null;
  dispatcherEmail: string | null;
  dispatcherRepliedAt: string | null;
  dispatcherCompliance: DispatcherCompliance | string | null;
  source?: string | null;
  /** Same month bucket as summary SQL (DATE(email_date|created_at)). */
  periodMonthKey?: string | null;
  /** Same calendar day as summary SQL — for week/month compliance filters. */
  periodDayYmd?: string | null;
};

export type DetentionComplianceWeek = {
  key: string;
  label: string;
  start: string;
  end: string;
  received: number;
  answered: number;
  unanswered: number;
};

export type DetentionComplianceGroup = {
  dispatcher: string;
  dispatcherEmail: string | null;
  total: number;
  ok: number;
  missed: number;
  pending: number;
  noFollowUp: number;
  na: number;
  items: DetentionComplianceItem[];
};

export type DetentionNote = {
  id: number;
  detentionId: string;
  author: string | null;
  body: string;
  createdAt: string;
};

export type DetentionListItem = Detention & {
  noteCount: number;
  /** OpenRoad load_financials.detention_sum for this load, when linked. */
  openRoadDetentionAmount?: number | null;
  /** Paid XXII amount vs OpenRoad detention on the same load. */
  openRoadPaidMatch?: boolean | null;
};

export type DetentionKpis = {
  total: number;
  open: number;
  awaitingUs: number;
  followUpDue: number;
  paid: number;
  openAmount: number;
  /** Sum of manually entered received amounts on Paid claims (settled_amount). */
  paidAmount: number;
  /** Billed/expected amounts on Paid claims (amount from email or policy). */
  paidExpected: number;
  /** Actually received on Paid claims (settled_amount only). */
  paidReceived: number;
  /** Received on Paid claims excluding rows with the OR mismatch label. */
  paidReceivedExclOrMismatch: number;
  /** Paid count ÷ all detentions, one decimal. */
  paidRate: number;
  /** Art Ops Tasks parity (windowed — usually last 90 days). */
  billedAmount: number;
  billedCount: number;
  outstandingAmount: number;
  newCount: number;
  pendingPodCount: number;
  submittedCount: number;
  deniedCount: number;
  receivedAmount: number;
  decidedAmount: number;
  successRate: number;
  totalDetentionMins: number;
  avgDetentionMins: number;
};

export type DetentionStatusBucket = {
  key: string;
  label: string;
  count: number;
  amount: number;
};

export type DetentionAgeingBucket = {
  key: string;
  label: string;
  count: number;
  amount: number;
};

export type DetentionMonthPoint = {
  key: string;
  label: string;
  billed: number;
  received: number;
};

export type DetentionPartyRow = {
  name: string;
  /** Non-denied detention claims (approved volume). */
  detentions: number;
  paidDetentions: number;
  hours: number;
  billed: number;
  received: number;
  rate: number;
  /** One of the three largest billed-minus-received gaps. */
  needsAttention?: boolean;
};

export type DetentionAnalytics = {
  days: number;
  kpis: DetentionKpis;
  progressive: DetentionStatusBucket[];
  ageing: DetentionAgeingBucket[];
  byStatus: DetentionStatusBucket[];
  byMonth: DetentionMonthPoint[];
  byCustomer: DetentionPartyRow[];
  byDispatcher: DetentionPartyRow[];
};

export const DEFAULT_RATE_PER_HOUR = 25;
/** Ignore new email intake under this dollar amount (Art's rule). */
export const MIN_BILLABLE_AMOUNT = 50;

export function isDetentionStatus(value: string): value is DetentionStatus {
  return (DETENTION_STATUSES as readonly string[]).includes(value);
}

export function computeAmountFromMins(
  mins: number | null | undefined,
  ratePerHour = DEFAULT_RATE_PER_HOUR
): number | null {
  if (mins == null || !Number.isFinite(mins) || mins <= 0) return null;
  return Math.round((mins / 60) * ratePerHour * 100) / 100;
}
