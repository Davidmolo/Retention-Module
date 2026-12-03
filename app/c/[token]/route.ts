import { recordCampaignLinkClick } from "@/lib/driverComms/linkTracking";

export const dynamic = "force-dynamic";

/** Public short link from campaign SMS → log click → redirect to original URL. */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  const raw = String(token || "").trim();
  if (!raw) return new Response("Not found", { status: 404 });
  const target = await recordCampaignLinkClick(raw);
  if (!target) return new Response("Not found", { status: 404 });
  return Response.redirect(target, 302);
}