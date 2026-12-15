import { access, mkdir, readFile, unlink, writeFile } from "fs/promises";
import { constants } from "fs";
import { join } from "path";

const LOGO_EXT = ["png", "jpg", "jpeg", "webp"] as const;
const MAX_BYTES = 2 * 1024 * 1024;

export function brandLogoDir(): string {
  return (
    process.env.CULTURE_BRAND_LOGO_DIR?.trim() ||
    join(process.cwd(), "data", "culture", "brand-logos")
  );
}

export function brandLogoApiPath(slug: string): string {
  return `/api/culture/brand-logo/${encodeURIComponent(slug)}`;
}

function contentTypeForExt(ext: string): string {
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

export function validateBrandLogoFile(file: File): string | null {
  if (file.size > MAX_BYTES) return "Logo must be 2 MB or smaller.";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!LOGO_EXT.includes(ext as (typeof LOGO_EXT)[number])) {
    return "Use PNG, JPG, or WebP.";
  }
  return null;
}

async function readable(path: string): Promise<boolean> {
  try {
    await access(path, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

export async function writeBrandLogoFile(
  slug: string,
  file: File,
): Promise<{ ext: string }> {
  const err = validateBrandLogoFile(file);
  if (err) throw Object.assign(new Error(err), { status: 400 });
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const dir = brandLogoDir();
  await mkdir(dir, { recursive: true });
  for (const other of LOGO_EXT) {
    const p = join(dir, `${slug}.${other}`);
    if (await readable(p)) await unlink(p).catch(() => {});
  }
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, `${slug}.${ext}`), buf);
  return { ext };
}

export async function readBrandLogoBytes(
  slug: string,
): Promise<{ buf: Buffer; contentType: string } | null> {
  const dir = brandLogoDir();
  for (const ext of LOGO_EXT) {
    const p = join(dir, `${slug}.${ext}`);
    if (await readable(p)) {
      const buf = await readFile(p);
      if (buf.length > 0) {
        return { buf, contentType: contentTypeForExt(ext) };
      }
    }
  }
  for (const ext of LOGO_EXT) {
    const p = join(process.cwd(), "public", "hire", "logos", `${slug}.${ext}`);
    if (await readable(p)) {
      const buf = await readFile(p);
      return { buf, contentType: contentTypeForExt(ext) };
    }
  }
  if (slug === "xxii") {
    const p = join(process.cwd(), "public", "logo.png");
    if (await readable(p)) {
      return { buf: await readFile(p), contentType: "image/png" };
    }
  }
  return null;
}