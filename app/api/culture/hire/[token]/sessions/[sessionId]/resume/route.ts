import { fail, ok } from "@/lib/http";
import { getInvitationByToken, saveSessionResume } from "@/lib/culture/store";
import { saveResumeFile } from "@/lib/culture/resumeStorage";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string; sessionId: string }> },
) {
  try {
    const { token, sessionId } = await params;
    const inv = await getInvitationByToken(token);
    if (!inv) return fail(new Error("Invitation not found"), 404);
    if (inv.category === "general") {
      return fail(new Error("Resume not used for general surveys"), 400);
    }
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail(new Error("No file uploaded"), 400);
    const key = await saveResumeFile(file);
    const result = await saveSessionResume(sessionId, key, { invitationToken: token });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}