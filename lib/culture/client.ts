"use client";

export async function cultureApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers, credentials: "same-origin" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Request failed";
    if (/ECONNRESET|fetch failed|Failed to fetch/i.test(msg)) {
      throw new Error("Connection lost. Wait a moment and refresh the page.");
    }
    throw e;
  }
  let json: { ok: boolean; data?: T; error?: string };
  try {
    json = (await res.json()) as typeof json;
  } catch {
    throw new Error(res.statusText || "Request failed");
  }
  if (!json.ok) {
    const err = json.error || res.statusText;
    if (/ECONNRESET/i.test(err)) {
      throw new Error("Database connection reset. Refresh the page or restart the dev server.");
    }
    throw new Error(err);
  }
  return json.data as T;
}

export async function cultureUpload<T>(path: string, file: File): Promise<T> {
  const form = new FormData();
  form.set("file", file);
  const res = await fetch(path, {
    method: "POST",
    body: form,
    credentials: "same-origin",
  });
  const json = (await res.json()) as {
    ok: boolean;
    data?: T;
    error?: string;
  };
  if (!json.ok) throw new Error(json.error || res.statusText);
  return json.data as T;
}