import { readBrandLogoBytes } from "@/lib/culture/brandLogoStorage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const row = await readBrandLogoBytes(slug);
  if (!row) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(row.buf, {
    headers: {
      "Content-Type": row.contentType,
      "Content-Length": String(row.buf.length),
      "Cache-Control": "public, max-age=86400",
    },
  });
}