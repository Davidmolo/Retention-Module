import { getAuthUser } from "@/lib/auth";
import {
  listBroadcastTargets,
  runFleetBroadcast,
  type FleetBroadcastJob,
} from "@/lib/driverComms/fleetBroadcast";
import { filesFromFormData } from "@/lib/driverComms/smsMedia";
import { fail, ok } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Fleet-wide SMS/MMS via XXII Century GHL.
 * Returns immediately; sends run in-process (PM2) so nginx does not 504 mid-blast.
 */
export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      const err = new Error("Unauthorized");
      (err as Error & { status?: number }).status = 401;
      throw err;
    }

    const ct = req.headers.get("content-type") || "";
    let text = "";
    let files: Awaited<ReturnType<typeof filesFromFormData>> = [];
    let driverIds: string[] | null = null;

    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      text = String(form.get("text") || "").trim();
      files = await filesFromFormData(form);
      const rawIds = String(form.get("driverIds") || "").trim();
      if (rawIds) {
        try {
          const parsed = JSON.parse(rawIds) as unknown;
          if (Array.isArray(parsed)) driverIds = parsed.map(String);
        } catch {
          driverIds = rawIds
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
    } else {
      const body = (await req.json().catch(() => ({}))) as {
        text?: string;
        driverIds?: string[];
      };
      text = String(body.text || "").trim();
      if (Array.isArray(body.driverIds) && body.driverIds.length) {
        driverIds = body.driverIds.map(String);
      }
    }

    if (!text && !files.length) {
      const err = new Error("Message text or attachment is required");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }

    const sentBy =
      (user.displayName || user.username || "Admin").trim() || "Admin";
    const targets = await listBroadcastTargets(driverIds);

    const job: FleetBroadcastJob = { text, files, driverIds, sentBy };
    void runFleetBroadcast(job)
      .then((result) => {
        console.info(
          `[fleet-broadcast] done sent=${result.sent} skipped=${result.skipped} failed=${result.failed} targets=${result.totalTargets}`,
        );
      })
      .catch((err) => {
        console.error("[fleet-broadcast]", err);
      });

    return ok({
      started: true,
      totalTargets: targets.length,
      smsProviderHint: "GHL (XXII Century)",
      message:
        "Broadcast is sending in the background. Refresh Driver inbox threads over the next few minutes to confirm.",
    });
  } catch (error) {
    return fail(error);
  }
}