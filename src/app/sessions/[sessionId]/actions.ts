"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logger } from "@/server/logger";
import { deleteSession } from "@/server/sessions";

export async function confirmSessionDeletion(
  sessionId: string,
): Promise<string> {
  try {
    await deleteSession(sessionId);
  } catch (err) {
    logger.error({ err, sessionId }, "Session deletion failed");
    return "Could not delete this session. Please try again.";
  }

  revalidatePath(`/sessions/${encodeURIComponent(sessionId)}`);
  revalidatePath("/sessions");
  revalidatePath("/");
  redirect("/sessions");
}
