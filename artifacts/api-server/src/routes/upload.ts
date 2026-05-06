import { Router } from "express";
import { db } from "@workspace/db";
import { sessionsTable, agentStatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UploadCodeBody } from "@workspace/api-zod";

const router = Router();

router.post("/upload", async (req, res) => {
  const parse = UploadCodeBody.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: "validation_error", message: parse.error.message });
  }
  const { sessionId, sourceType, gitUrl } = parse.data;

  try {
    const [session] = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.id, sessionId));
    if (!session) {
      return res.status(404).json({ error: "not_found", message: "Session not found" });
    }

    await db
      .update(sessionsTable)
      .set({ status: "running", repoUrl: gitUrl ?? session.repoUrl })
      .where(eq(sessionsTable.id, sessionId));

    res.json({
      sessionId,
      status: "accepted",
      message: "Analysis pipeline queued. Connect to WebSocket for live progress.",
    });
  } catch (err) {
    req.log.error({ err }, "Failed to process upload");
    res.status(500).json({ error: "internal_error", message: "Failed to process upload" });
  }
});

export default router;
