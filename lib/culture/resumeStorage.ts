import { access, mkdir, readFile, writeFile } from "fs/promises";
import { join } from "path";
import { constants } from "fs";
import { nanoid } from "nanoid";

const ALLOWED_EXT = new Set(["pdf", "doc", "docx"]);
const MAX_BYTES = 5 * 1024 * 1024;

export function resumeDir(): string {
  return (
    process.env.CULTURE_RESUME_DIR?.trim() ||
    join(process.cwd(), "data", "culture", "resumes")
  );
}

export function validateResumeFile(file: File): string | null {
  if (file.size > MAX_BYTES) return "Resume must be 5 MB or smaller.";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXT.has(ext)) return "Use PDF, DOC, or DOCX.";
  return null;
}

export async function saveResumeFile(file: File): Promise<string> {
  const err = validateResumeFile(file);
  if (err) throw Object.assign(new Error(err), { status: 400 });
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const key = `${nanoid()}.${ext}`;
  const dir = resumeDir();
  await mkdir(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, key), buf);
  return key;
}

export function resumeContentType(fileKey: string): string {
  const ext = fileKey.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "application/pdf";
  if (ext === "doc") return "application/msword";
  if (ext === "docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return "application/octet-stream";
}

export async function readResumeFile(fileKey: string): Promise<Buffer> {
  const filePath = join(resumeDir(), fileKey);
  await access(filePath, constants.R_OK);
  return readFile(filePath);
}