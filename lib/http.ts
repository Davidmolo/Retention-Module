import { NextResponse } from "next/server";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(error: unknown, fallbackStatus = 500) {
  const err = error as Error & { status?: number; code?: string };
  if (error instanceof Error && "status" in error && typeof (error as { status: number }).status === "number") {
    fallbackStatus = (error as { status: number }).status;
  }
  return NextResponse.json(
    { ok: false, error: err.message || "Server error", code: err.code },
    { status: err.status || fallbackStatus }
  );
}
