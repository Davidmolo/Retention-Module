import { nanoid } from "nanoid";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";
import {
  canonicalDispatcherName,
  dispatcherMatchKeys,
  uniqueCanonicalDispatchers,
} from "./dispatcherNames";
import { appendEmailDayFilters } from "./dateFilters";
import { assertPaidHasReceivedAmount } from "./amounts";
import {
  adminOpenRoadAmount,
  OPENROAD_DETENTION_SQL,
  OPENROAD_MISMATCH_SQL,
  OPENROAD_LOAD_MATCH_SQL,
  openRoadPaidMatch,
} from "./openRoadPaid";
import { resolveManualDetentionLoadNumber } from "./gpLoad";
import {
  resolveArCompliance,
  resolveDispatcherCompliance,
} from "./compliance";
import { isUsableOpenRoadLoadUrl, openRoadLoadHref } from "./parseOpenRoadEmail";
import {
  DETENTION_STATUSES,
  type Detention,
  type DetentionHistoryEvent,
  type DetentionKpis,
  type DetentionListItem,
  type DetentionNote,
  type DetentionStatus,
  isDetentionStatus,
} from "./types";

interface DetentionRow extends RowDataPacket {
  id: string;
  customer: string | null;
  customer_email: string | null;
  dispatcher: string | null;
  dispatcher_email: string | null;
  load_number: string | null;
  shipment_number: string | null;
  driver_name: string | null;
  driver_number: string | null;
  truck_number: string | null;
  stop_type: string | null;
  pu_location: string | null;
  pu_appt: string | null;
  del_location: string | null;
  del_appt: string | null;
  arrival_time: string | null;
  detention_start: string | null;
  driver_departure: string | null;
  detention_mins: number | null;
  detention_time_label: string | null;
  rate_per_hour: string | number;
  amount: string | number | null;
  billable_amount: string | number | null;
  settled_amount: string | number | null;
  status: string;
  awaiting_us: number;
  follow_up_date: Date | string | null;
  load_link: string | null;
  openroad_load_id?: number | null;
  thread_url: string | null;
  message_id: string | null;
  thread_id: string | null;
  calendar_event_id: string | null;
  email_date: Date | string | null;
  last_reply_from: string | null;
  last_reply_at: Date | string | null;
  dispatcher_replied_at: Date | string | null;
  dispatcher_compliance: string | null;
  dispatcher_compliance_checked_at: Date | string | null;
  history_json: string | DetentionHistoryEvent[] | null;
  source: string;
  created_at: Date | string;
  updated_at: Date | string;
  note_count?: number;
}

interface NoteRow extends RowDataPacket {
  id: number;
  detention_id: string;
  author: string | null;
  body: string;
  created_at: Date | string;
}

function toIso(v: Date | string | null | undefined): string | null {
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString();
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toISOString();
}

function toDateOnly(v: Date | string | null | undefined): string | null {
  if (v == null || v === "") return null;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) {
    return v.slice(0, 10);
  }
  const iso = toIso(v);
  return iso ? iso.slice(0, 10) : null;
}

function toNum(v: string | number | null | undefined): number | null {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function parseHistory(
  raw: string | DetentionHistoryEvent[] | null | undefined
): DetentionHistoryEvent[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapDetention(row: DetentionRow): Detention {
  const status = isDetentionStatus(row.status) ? row.status : row.status;
  return {
    id: row.id,
    customer: row.customer,
    customerEmail: row.customer_email,
    dispatcher: row.dispatcher
      ? canonicalDispatcherName(row.dispatcher)
      : null,
    dispatcherEmail: row.dispatcher_email ?? null,
    loadNumber: row.load_number,
    shipmentNumber: row.shipment_number,
    driverName: row.driver_name,
    driverNumber: row.driver_number,
    truckNumber: row.truck_number,
    stopType: row.stop_type,
    puLocation: row.pu_location,
    puAppt: row.pu_appt,
    delLocation: row.del_location,
    delAppt: row.del_appt,
    arrivalTime: row.arrival_time,
    detentionStart: row.detention_start,
    driverDeparture: row.driver_departure,
    detentionMins: row.detention_mins == null ? null : Number(row.detention_mins),
    detentionTimeLabel: row.detention_time_label,
    ratePerHour: toNum(row.rate_per_hour) ?? 25,
    amount: toNum(row.amount),
    billableAmount: toNum(row.billable_amount),
    settledAmount: toNum(row.settled_amount),
    status,
    awaitingUs: Boolean(row.awaiting_us),
    followUpDate: toDateOnly(row.follow_up_date),
    loadLink: openRoadLoadHref(
      row.load_link,
      row.openroad_load_id == null ? null : Number(row.openroad_load_id)
    ),
    threadUrl: row.thread_url,
    messageId: row.message_id,
    threadId: row.thread_id,
    calendarEventId: row.calendar_event_id,
    emailDate: toIso(row.email_date),
    lastReplyFrom: row.last_reply_from,
    lastReplyAt: toIso(row.last_reply_at),
    dispatcherRepliedAt: toIso(row.dispatcher_replied_at),
    dispatcherCompliance: row.dispatcher_compliance ?? null,
    dispatcherComplianceCheckedAt: toIso(row.dispatcher_compliance_checked_at),
    history: parseHistory(row.history_json),
    source: row.source || "import",
    createdAt: toIso(row.created_at) || new Date().toISOString(),
    updatedAt: toIso(row.updated_at) || new Date().toISOString(),
  };
}

const OPENROAD_LOAD_ID_SQL = `
  (SELECT l.id FROM loads l
    WHERE ${OPENROAD_LOAD_MATCH_SQL}
    ORDER BY l.id DESC
    LIMIT 1) AS openroad_load_id`;

const SELECT_COLS = `
  id, customer, customer_email, dispatcher, dispatcher_email, load_number, shipment_number,
  driver_name, driver_number, truck_number, stop_type,
  pu_location, pu_appt, del_location, del_appt,
  arrival_time, detention_start, driver_departure, detention_mins,
  detention_time_label, rate_per_hour, amount, billable_amount, settled_amount,
  status, awaiting_us, follow_up_date, load_link, thread_url,
  message_id, thread_id, calendar_event_id, email_date,
  last_reply_from, last_reply_at, dispatcher_replied_at, dispatcher_compliance,
  dispatcher_compliance_checked_at, history_json, source, created_at, updated_at
`;

export type DetentionSort =
  | "default"
  | "emailDateDesc"
  | "emailDateAsc";

export type ListDetentionsOpts = {
  status?: string;
  search?: string;
  dispatcher?: string;
  awaitingUs?: boolean;
  followUpDue?: boolean;
  /** YYYY-MM-DD — match email received date (falls back to created_at). */
  emailDate?: string;
  emailMonth?: string;
  emailYear?: string;
  emailFrom?: string;
  emailTo?: string;
  /** Only claims with email/created date within the last N days (0 = all). */
  days?: number;
  /** Paid rows where received amount ≠ OpenRoad detention_sum (incl. missing OR). */
  openRoadMismatch?: boolean;
  sort?: DetentionSort;
  /** 1-based page number */
  page?: number;
  /** Rows per page (default 25, max 100) */
  pageSize?: number;
};

export type DetentionListResult = {
  items: DetentionListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function isYmd(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

/** Calendar date of the detention email (or created_at when email_date is empty). */
const EMAIL_DAY_EXPR = "DATE(COALESCE(d.email_date, d.created_at))";

function buildDetentionListWhere(opts: ListDetentionsOpts): {
  conds: string[];
  params: unknown[];
} {
  const conds: string[] = ["1=1"];
  const params: unknown[] = [];

  if (opts.status && opts.status !== "all") {
    conds.push("d.status = ?");
    params.push(opts.status);
  }
  if (opts.dispatcher?.trim()) {
    const keys = dispatcherMatchKeys(opts.dispatcher);
    if (keys.length === 1) {
      conds.push("LOWER(TRIM(d.dispatcher)) = ?");
      params.push(keys[0]);
    } else if (keys.length > 1) {
      conds.push(
        `LOWER(TRIM(d.dispatcher)) IN (${keys.map(() => "?").join(",")})`
      );
      params.push(...keys);
    }
  }
  if (opts.awaitingUs) {
    conds.push("d.awaiting_us = 1");
  }
  if (opts.followUpDue) {
    conds.push("d.follow_up_date IS NOT NULL AND d.follow_up_date <= CURDATE()");
    conds.push("d.status NOT IN ('Paid','Denied')");
  }
  appendEmailDayFilters(conds, params, opts, EMAIL_DAY_EXPR);
  if (opts.openRoadMismatch) {
    conds.push(OPENROAD_MISMATCH_SQL);
  }
  if (opts.search?.trim()) {
    const q = `%${opts.search.trim()}%`;
    conds.push(
      `(d.customer LIKE ? OR d.driver_name LIKE ? OR d.load_number LIKE ?
        OR d.shipment_number LIKE ? OR d.dispatcher LIKE ? OR d.truck_number LIKE ?)`
    );
    params.push(q, q, q, q, q, q);
  }
  return { conds, params };
}

export async function listDetentions(
  opts: ListDetentionsOpts = {}
): Promise<DetentionListResult> {
  const pool = getPool();
  const { conds, params } = buildDetentionListWhere(opts);
  const whereSql = conds.join(" AND ");

  // Default + filters: newest email first (open claims still above Paid/Denied)
  let orderBy = `
        CASE WHEN d.status IN ('Paid','Denied') THEN 1 ELSE 0 END,
        COALESCE(d.email_date, d.created_at) DESC,
        d.id DESC`;
  if (opts.sort === "emailDateAsc") {
    orderBy = `COALESCE(d.email_date, d.created_at) ASC, d.id ASC`;
  } else if (opts.sort === "emailDateDesc") {
    orderBy = `COALESCE(d.email_date, d.created_at) DESC, d.id DESC`;
  }

  const pageSize = Math.min(200, Math.max(1, Number(opts.pageSize) || 25));
  const page = Math.max(1, Number(opts.page) || 1);
  const offset = (page - 1) * pageSize;

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM detentions d WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const [rows] = await pool.query<DetentionRow[]>(
    `SELECT d.*,
            ${OPENROAD_LOAD_ID_SQL},
            ${OPENROAD_DETENTION_SQL} AS openroad_detention_sum,
            (SELECT COUNT(*) FROM detention_notes n WHERE n.detention_id = d.id) AS note_count
       FROM detentions d
      WHERE ${whereSql}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    items: rows.map((r) => {
      const base = mapDetention(r);
      const openRoadDetentionAmount = toNum(
        (r as RowDataPacket).openroad_detention_sum
      );
      const adminAmount = adminOpenRoadAmount({
        status: base.status,
        settledAmount: base.settledAmount,
        amount: base.amount,
      });
      return {
        ...base,
        noteCount: Number(r.note_count || 0),
        openRoadDetentionAmount,
        openRoadPaidMatch: openRoadPaidMatch(
          base.status,
          adminAmount,
          openRoadDetentionAmount
        ),
      };
    }),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function getDetentionKpis(): Promise<DetentionKpis> {
  // All-time ops KPIs + Art-style money metrics (full history)
  const { getDetentionKpisForWindow } = await import("./analytics");
  return getDetentionKpisForWindow(0);
}

export async function listDetentionDispatchers(): Promise<string[]> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT dispatcher
       FROM detentions
      WHERE dispatcher IS NOT NULL AND TRIM(dispatcher) <> ''
      ORDER BY dispatcher ASC`
  );
  return uniqueCanonicalDispatchers(rows.map((r) => String(r.dispatcher)));
}

export async function listDetentionCustomers(): Promise<string[]> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT TRIM(customer) AS name
       FROM detentions
      WHERE customer IS NOT NULL AND TRIM(customer) <> ''
      ORDER BY name ASC`
  );
  return rows.map((r) => String(r.name || "")).filter(Boolean);
}

export async function getDetention(id: string): Promise<Detention | null> {
  const pool = getPool();
  const [rows] = await pool.query<DetentionRow[]>(
    `SELECT ${SELECT_COLS},
            ${OPENROAD_LOAD_ID_SQL}
       FROM detentions d
      WHERE d.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] ? mapDetention(rows[0]) : null;
}

export async function deleteDetention(id: string): Promise<boolean> {
  const pool = getPool();
  await pool.query(`DELETE FROM detention_notes WHERE detention_id = ?`, [id]);
  const [res] = await pool.query<ResultSetHeader>(
    `DELETE FROM detentions WHERE id = ?`,
    [id]
  );
  return res.affectedRows > 0;
}

export async function listDetentionNotes(
  detentionId: string
): Promise<DetentionNote[]> {
  const pool = getPool();
  const [rows] = await pool.query<NoteRow[]>(
    `SELECT id, detention_id, author, body, created_at
       FROM detention_notes
      WHERE detention_id = ?
      ORDER BY created_at DESC`,
    [detentionId]
  );
  return rows.map((r) => ({
    id: r.id,
    detentionId: r.detention_id,
    author: r.author,
    body: r.body,
    createdAt: toIso(r.created_at) || new Date().toISOString(),
  }));
}

export async function addDetentionNote(opts: {
  detentionId: string;
  author: string | null;
  body: string;
}): Promise<DetentionNote> {
  const pool = getPool();
  const body = opts.body.trim();
  if (!body) {
    const err = new Error("Note cannot be empty");
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO detention_notes (detention_id, author, body) VALUES (?, ?, ?)`,
    [opts.detentionId, opts.author, body]
  );
  await appendHistory(opts.detentionId, {
    type: "comment",
    timestamp: new Date().toISOString(),
    user: opts.author || "user",
    text: body,
  });
  return {
    id: res.insertId,
    detentionId: opts.detentionId,
    author: opts.author,
    body,
    createdAt: new Date().toISOString(),
  };
}

async function appendHistory(
  id: string,
  event: DetentionHistoryEvent
): Promise<void> {
  const pool = getPool();
  const current = await getDetention(id);
  if (!current) return;
  const history = [...current.history, event];
  await pool.query(`UPDATE detentions SET history_json = ? WHERE id = ?`, [
    JSON.stringify(history),
    id,
  ]);
}

export type UpdateDetentionPatch = {
  status?: string;
  awaitingUs?: boolean;
  followUpDate?: string | null;
  settledAmount?: number | null;
  amount?: number | null;
  ratePerHour?: number | null;
  billableAmount?: number | null;
  actor?: string | null;
};

export async function updateDetention(
  id: string,
  patch: UpdateDetentionPatch
): Promise<Detention> {
  const current = await getDetention(id);
  if (!current) {
    const err = new Error("Detention not found");
    (err as Error & { status?: number }).status = 404;
    throw err;
  }

  const nextStatus = patch.status ?? current.status;
  const nextSettled =
    patch.settledAmount !== undefined
      ? patch.settledAmount
      : current.settledAmount;
  assertPaidHasReceivedAmount(nextStatus, nextSettled);

  const pool = getPool();
  const sets: string[] = [];
  const params: unknown[] = [];
  const actor = patch.actor || "user";
  const events: DetentionHistoryEvent[] = [];

  if (patch.status != null && patch.status !== current.status) {
    if (!isDetentionStatus(patch.status)) {
      const err = new Error(
        `Invalid status. Use one of: ${DETENTION_STATUSES.join(", ")}`
      );
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    sets.push("status = ?");
    params.push(patch.status);
    events.push({
      type: "update",
      timestamp: new Date().toISOString(),
      user: actor,
      field: "Status",
      from: current.status,
      to: patch.status,
    });

    // Paid / Denied → drop “No follow up” (follow-up no longer required).
    if (patch.status === "Paid" || patch.status === "Denied") {
      const nextCompliance = resolveDispatcherCompliance({
        status: patch.status,
        emailDate: current.emailDate,
        repliedAt: current.dispatcherRepliedAt,
        hasDispatcherEmail: Boolean(current.dispatcherEmail?.includes("@")),
        hasDetentionEmail:
          current.source !== "manual" &&
          Boolean(
            current.threadId?.trim() ||
              current.messageId?.trim() ||
              current.threadUrl?.trim()
          ),
      });
      if (nextCompliance !== current.dispatcherCompliance) {
        sets.push("dispatcher_compliance = ?");
        params.push(nextCompliance);
        sets.push("dispatcher_compliance_checked_at = CURRENT_TIMESTAMP(3)");
      }
      const nextAr = resolveArCompliance({
        status: patch.status,
        teamRepliedAt: current.dispatcherRepliedAt,
        arRepliedAt: null,
      });
      sets.push("ar_compliance = ?");
      params.push(nextAr);
      sets.push("ar_compliance_checked_at = CURRENT_TIMESTAMP(3)");
    }
  }

  if (
    patch.awaitingUs != null &&
    Boolean(patch.awaitingUs) !== current.awaitingUs
  ) {
    sets.push("awaiting_us = ?");
    params.push(patch.awaitingUs ? 1 : 0);
    events.push({
      type: "update",
      timestamp: new Date().toISOString(),
      user: actor,
      field: "Awaiting Us",
      from: current.awaitingUs ? "YES" : "NO",
      to: patch.awaitingUs ? "YES" : "NO",
    });
  }

  if (patch.followUpDate !== undefined) {
    const next = patch.followUpDate ? patch.followUpDate.slice(0, 10) : null;
    if (next !== current.followUpDate) {
      sets.push("follow_up_date = ?");
      params.push(next);
      events.push({
        type: "update",
        timestamp: new Date().toISOString(),
        user: actor,
        field: "Follow Up Date",
        from: current.followUpDate || "",
        to: next || "",
      });
    }
  }

  if (patch.settledAmount !== undefined) {
    const next = patch.settledAmount;
    if (next !== current.settledAmount) {
      sets.push("settled_amount = ?");
      params.push(next);
      events.push({
        type: "update",
        timestamp: new Date().toISOString(),
        user: actor,
        field: "Settled Amount",
        from: current.settledAmount == null ? "" : String(current.settledAmount),
        to: next == null ? "" : String(next),
      });
    }
  }

  if (patch.amount !== undefined) {
    const next = patch.amount;
    if (next !== current.amount) {
      sets.push("amount = ?");
      params.push(next);
      events.push({
        type: "update",
        timestamp: new Date().toISOString(),
        user: actor,
        field: "Amount Billed",
        from: current.amount == null ? "" : String(current.amount),
        to: next == null ? "" : String(next),
      });
    }
  }

  if (patch.billableAmount !== undefined) {
    const next = patch.billableAmount;
    if (next !== current.billableAmount) {
      sets.push("billable_amount = ?");
      params.push(next);
    }
  }

  if (patch.ratePerHour !== undefined && patch.ratePerHour != null) {
    const next = Number(patch.ratePerHour);
    if (Number.isFinite(next) && next !== current.ratePerHour) {
      sets.push("rate_per_hour = ?");
      params.push(next);
      events.push({
        type: "update",
        timestamp: new Date().toISOString(),
        user: actor,
        field: "Rate Per Hour",
        from: String(current.ratePerHour),
        to: String(next),
      });
    }
  }

  if (!sets.length) return current;

  params.push(id);
  await pool.query(
    `UPDATE detentions SET ${sets.join(", ")} WHERE id = ?`,
    params
  );

  for (const ev of events) {
    await appendHistory(id, ev);
  }

  const updated = await getDetention(id);
  if (!updated) {
    const err = new Error("Detention not found after update");
    (err as Error & { status?: number }).status = 404;
    throw err;
  }
  return updated;
}

export type UpsertDetentionInput = {
  id: string;
  customer?: string | null;
  customerEmail?: string | null;
  dispatcher?: string | null;
  dispatcherEmail?: string | null;
  loadNumber?: string | null;
  shipmentNumber?: string | null;
  driverName?: string | null;
  driverNumber?: string | null;
  truckNumber?: string | null;
  stopType?: string | null;
  puLocation?: string | null;
  puAppt?: string | null;
  delLocation?: string | null;
  delAppt?: string | null;
  arrivalTime?: string | null;
  detentionStart?: string | null;
  driverDeparture?: string | null;
  detentionMins?: number | null;
  detentionTimeLabel?: string | null;
  ratePerHour?: number;
  amount?: number | null;
  billableAmount?: number | null;
  settledAmount?: number | null;
  status?: string;
  awaitingUs?: boolean;
  followUpDate?: string | null;
  loadLink?: string | null;
  threadUrl?: string | null;
  messageId?: string | null;
  threadId?: string | null;
  calendarEventId?: string | null;
  emailDate?: string | null;
  lastReplyFrom?: string | null;
  lastReplyAt?: string | null;
  history?: DetentionHistoryEvent[];
  source?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type DetentionLoadMatch = {
  id: string;
  source: string;
  messageId: string | null;
  threadId: string | null;
  status: string;
};

function mapLoadMatch(r: RowDataPacket): DetentionLoadMatch {
  return {
    id: String(r.id),
    source: String(r.source || ""),
    messageId: r.message_id ? String(r.message_id) : null,
    threadId: r.thread_id ? String(r.thread_id) : null,
    status: String(r.status || ""),
  };
}

/** Same Gmail thread already has a claim — never insert a second row. */
export async function findDetentionByThreadId(
  threadId: string | null | undefined
): Promise<DetentionLoadMatch | null> {
  const tid = threadId?.trim();
  if (!tid) return null;
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, source, message_id, thread_id, status
     FROM detentions
     WHERE thread_id = ?
     ORDER BY created_at ASC
     LIMIT 1`,
    [tid]
  );
  return rows[0] ? mapLoadMatch(rows[0]) : null;
}

/**
 * Find an existing claim for the same load (sheet import + Gmail double-ingest).
 * 1) load + amount within ±hours of emailDate
 * 2) fallback: same load + amount (any time) — prevents TZ twin rows forever
 */
export async function findDetentionByLoadNearEmail(opts: {
  loadNumber: string;
  shipmentNumber?: string | null;
  amount?: number | null;
  emailDateMysql?: string | null;
  hoursWindow?: number;
  /** When set, ignore a row we are about to upsert (CSV re-import). */
  excludeId?: string | null;
}): Promise<DetentionLoadMatch | null> {
  const load = opts.loadNumber?.trim();
  if (!load) return null;
  const hours =
    Number.isFinite(opts.hoursWindow) && (opts.hoursWindow as number) > 0
      ? Math.floor(opts.hoursWindow as number)
      : 48;
  const pool = getPool();

  const build = (withTime: boolean) => {
    const conds = [`TRIM(load_number) = ?`];
    const params: unknown[] = [load];
    if (opts.excludeId?.trim()) {
      conds.push(`id <> ?`);
      params.push(opts.excludeId.trim());
    }
    const ship = opts.shipmentNumber?.trim();
    if (ship) {
      // Sheet often drops a leading zero on shipment # — compare digit-normalized.
      conds.push(
        `(shipment_number IS NULL OR TRIM(shipment_number) = '' OR REPLACE(TRIM(shipment_number),' ','') = ? OR TRIM(LEADING '0' FROM TRIM(shipment_number)) = TRIM(LEADING '0' FROM ?))`
      );
      params.push(ship.replace(/\s+/g, ""), ship.replace(/\s+/g, ""));
    }
    // Amount match is the first pass. Same load + shipment still merges later
    // when the amounts differ slightly.
    if (opts.amount != null && Number.isFinite(opts.amount)) {
      conds.push(`ABS(COALESCE(amount, 0) - ?) < 0.02`);
      params.push(opts.amount);
    } else {
      // Without amount, only match empty/null amount rows (avoid false merges).
      conds.push(`(amount IS NULL OR amount = 0)`);
    }
    if (withTime && opts.emailDateMysql) {
      conds.push(
        `(email_date IS NULL OR ABS(TIMESTAMPDIFF(HOUR, email_date, ?)) <= ?)`
      );
      params.push(opts.emailDateMysql, hours);
    }
    return { conds, params };
  };

  const orderSql = `
     ORDER BY
       CASE
         WHEN source IN ('sheet_import', 'sheet_import+gmail') THEN 0
         WHEN source = 'gmail_intake' THEN 1
         ELSE 2
       END,
       created_at ASC
     LIMIT 1`;

  const timed = build(true);
  const [timedRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, source, message_id, thread_id, status
     FROM detentions
     WHERE ${timed.conds.join(" AND ")}
     ${orderSql}`,
    timed.params
  );
  if (timedRows[0]) return mapLoadMatch(timedRows[0]);

  // Fallback without time window — same load + amount is one claim.
  const any = build(false);
  const [anyRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, source, message_id, thread_id, status
     FROM detentions
     WHERE ${any.conds.join(" AND ")}
     ${orderSql}`,
    any.params
  );
  if (anyRows[0]) return mapLoadMatch(anyRows[0]);

  // Same load + same shipment is one claim even when the dollar amount differs
  // (Mantas: 2609-01167 showed twice at $221.25 and $217.08).
  const ship = opts.shipmentNumber?.trim();
  if (!ship) return null;
  const shipConds = [`TRIM(load_number) = ?`];
  const shipParams: unknown[] = [load];
  if (opts.excludeId?.trim()) {
    shipConds.push(`id <> ?`);
    shipParams.push(opts.excludeId.trim());
  }
  shipConds.push(
    `(REPLACE(TRIM(shipment_number),' ','') = ? OR TRIM(LEADING '0' FROM TRIM(shipment_number)) = TRIM(LEADING '0' FROM ?))`
  );
  shipParams.push(ship.replace(/\s+/g, ""), ship.replace(/\s+/g, ""));
  const [shipRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, source, message_id, thread_id, status
     FROM detentions
     WHERE ${shipConds.join(" AND ")}
     ${orderSql}`,
    shipParams
  );
  return shipRows[0] ? mapLoadMatch(shipRows[0]) : null;
}

/** Attach Gmail identity onto an existing sheet row (no second claim). */
export async function mergeGmailIntoDetention(opts: {
  detentionId: string;
  messageId: string;
  threadId: string;
  threadUrl: string;
  emailDate: string | null;
  historyNote: string;
}): Promise<void> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT history_json FROM detentions WHERE id = ? LIMIT 1`,
    [opts.detentionId]
  );
  const history = parseHistory(rows[0]?.history_json);
  history.push({
    type: "gmail_merged",
    timestamp: new Date().toISOString(),
    user: "gmail-intake",
    text: opts.historyNote,
  });
  // Prefer Gmail message/thread ids (needed for reply scan). Keep existing
  // sheet email_date so we do not re-introduce the UTC vs local twin skew.
  await pool.query(
    `UPDATE detentions SET
       message_id = ?,
       thread_id = ?,
       thread_url = ?,
       source = CASE
         WHEN source IN ('sheet_import', 'sheet_import+gmail') THEN 'sheet_import+gmail'
         ELSE 'gmail_intake'
       END,
       history_json = ?,
       updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    [
      opts.messageId,
      opts.threadId,
      opts.threadUrl,
      JSON.stringify(history),
      opts.detentionId,
    ]
  );
}

export async function upsertDetention(
  input: UpsertDetentionInput
): Promise<void> {
  const pool = getPool();
  const status =
    input.status && isDetentionStatus(input.status) ? input.status : "New";
  const createdAt = input.createdAt || new Date().toISOString().slice(0, 23).replace("T", " ");
  const updatedAt = input.updatedAt || createdAt;
  const dispatcher =
    input.dispatcher?.trim()
      ? canonicalDispatcherName(input.dispatcher)
      : null;
  await pool.query(
    `INSERT INTO detentions (
      id, customer, customer_email, dispatcher, dispatcher_email, load_number, shipment_number,
      driver_name, driver_number, truck_number, stop_type,
      pu_location, pu_appt, del_location, del_appt,
      arrival_time, detention_start, driver_departure, detention_mins,
      detention_time_label, rate_per_hour, amount, billable_amount, settled_amount,
      status, awaiting_us, follow_up_date, load_link, thread_url,
      message_id, thread_id, calendar_event_id, email_date,
      last_reply_from, last_reply_at, history_json, source, created_at, updated_at
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON DUPLICATE KEY UPDATE
      customer = VALUES(customer),
      customer_email = VALUES(customer_email),
      dispatcher = VALUES(dispatcher),
      dispatcher_email = VALUES(dispatcher_email),
      load_number = VALUES(load_number),
      shipment_number = VALUES(shipment_number),
      driver_name = VALUES(driver_name),
      driver_number = VALUES(driver_number),
      truck_number = VALUES(truck_number),
      stop_type = VALUES(stop_type),
      pu_location = VALUES(pu_location),
      pu_appt = VALUES(pu_appt),
      del_location = VALUES(del_location),
      del_appt = VALUES(del_appt),
      arrival_time = VALUES(arrival_time),
      detention_start = VALUES(detention_start),
      driver_departure = VALUES(driver_departure),
      detention_mins = VALUES(detention_mins),
      detention_time_label = VALUES(detention_time_label),
      rate_per_hour = VALUES(rate_per_hour),
      amount = VALUES(amount),
      billable_amount = VALUES(billable_amount),
      settled_amount = VALUES(settled_amount),
      status = VALUES(status),
      awaiting_us = VALUES(awaiting_us),
      follow_up_date = VALUES(follow_up_date),
      load_link = VALUES(load_link),
      thread_url = VALUES(thread_url),
      message_id = VALUES(message_id),
      thread_id = VALUES(thread_id),
      calendar_event_id = VALUES(calendar_event_id),
      email_date = VALUES(email_date),
      last_reply_from = VALUES(last_reply_from),
      last_reply_at = VALUES(last_reply_at),
      history_json = VALUES(history_json),
      source = VALUES(source),
      updated_at = VALUES(updated_at)`,
    [
      input.id,
      input.customer ?? null,
      input.customerEmail ?? null,
      dispatcher,
      input.dispatcherEmail ?? null,
      input.loadNumber ?? null,
      input.shipmentNumber ?? null,
      input.driverName ?? null,
      input.driverNumber ?? null,
      input.truckNumber ?? null,
      input.stopType ?? null,
      input.puLocation ?? null,
      input.puAppt ?? null,
      input.delLocation ?? null,
      input.delAppt ?? null,
      input.arrivalTime ?? null,
      input.detentionStart ?? null,
      input.driverDeparture ?? null,
      input.detentionMins ?? null,
      input.detentionTimeLabel ?? null,
      input.ratePerHour ?? 25,
      input.amount ?? null,
      input.billableAmount ?? null,
      input.settledAmount ?? null,
      status,
      input.awaitingUs === false ? 0 : 1,
      input.followUpDate ?? null,
      input.loadLink ?? null,
      input.threadUrl ?? null,
      input.messageId ?? null,
      input.threadId ?? null,
      input.calendarEventId ?? null,
      input.emailDate ?? null,
      input.lastReplyFrom ?? null,
      input.lastReplyAt ?? null,
      JSON.stringify(input.history || []),
      input.source || "import",
      createdAt,
      updatedAt,
    ]
  );
}

function parseDetentionMinutes(raw: string): number | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  const clock = text.match(/^(\d{1,3}):(\d{2})$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const hours = text.match(/^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)$/);
  if (hours) return Math.round(Number(hours[1]) * 60);
  const mins = text.match(/^(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes)$/);
  if (mins) return Math.round(Number(mins[1]));
  if (/^\d+$/.test(text)) return Number(text);
  return null;
}

export async function createManualDetention(input: {
  customer: string;
  dispatcher: string;
  loadNumber: string;
  driverName: string;
  puLocation?: string | null;
  puAppt?: string | null;
  delLocation?: string | null;
  emailDate: string;
  timeLabel?: string | null;
  amount: number;
  loadLink: string;
  actor?: string | null;
}): Promise<Detention> {
  const customer = input.customer.trim();
  const dispatcherName = input.dispatcher.trim();
  const driverName = input.driverName.trim();
  const emailDate = input.emailDate.trim();
  const loadLink = input.loadLink.trim();
  const loadNumber = await resolveManualDetentionLoadNumber({
    loadNumber: input.loadNumber,
    loadLink,
  });
  if (!customer || !dispatcherName || !loadNumber || !driverName) {
    const err = new Error("Customer, dispatcher, load number, and driver are required");
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(emailDate)) {
    const err = new Error("Email date must be YYYY-MM-DD");
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  if (!Number.isFinite(input.amount) || input.amount < 0) {
    const err = new Error("Amount must be a number");
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  if (!isUsableOpenRoadLoadUrl(loadLink)) {
    const err = new Error(
      "An OpenRoad load link is required before this detention can be added"
    );
    (err as Error & { status?: number }).status = 400;
    throw err;
  }

  const timeLabel = input.timeLabel?.trim() || null;
  const mins = timeLabel ? parseDetentionMinutes(timeLabel) : null;
  const amount = Math.round(input.amount * 100) / 100;
  const actor = input.actor?.trim() || "user";
  const id = nanoid(16);
  const history: DetentionHistoryEvent[] = [
    {
      type: "create",
      timestamp: new Date().toISOString(),
      user: actor,
      text: "Added manually",
    },
  ];

  await upsertDetention({
    id,
    customer,
    dispatcher: dispatcherName,
    loadNumber,
    driverName,
    puLocation: input.puLocation?.trim() || null,
    puAppt: input.puAppt?.trim() || null,
    delLocation: input.delLocation?.trim() || null,
    detentionMins: mins,
    detentionTimeLabel: timeLabel,
    amount,
    billableAmount: amount,
    status: "New",
    awaitingUs: true,
    emailDate: `${emailDate} 12:00:00`,
    history,
    source: "manual",
    loadLink,
  });

  const pool = getPool();
  await pool.query(
    `UPDATE detentions
        SET dispatcher_compliance = 'n/a',
            dispatcher_compliance_checked_at = CURRENT_TIMESTAMP(3)
      WHERE id = ?`,
    [id]
  );

  const created = await getDetention(id);
  if (!created) {
    const err = new Error("Detention was not saved");
    (err as Error & { status?: number }).status = 500;
    throw err;
  }
  return created;
}

export { DETENTION_STATUSES };
export type { DetentionStatus };
