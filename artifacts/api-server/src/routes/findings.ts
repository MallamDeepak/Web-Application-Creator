import { Router } from "express";
import { db } from "@workspace/db";
import { findingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GetFindingsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/findings/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  const queryParse = GetFindingsQueryParams.safeParse(req.query);
  const severity = queryParse.success ? queryParse.data.severity : undefined;

  try {
    const conditions = [eq(findingsTable.sessionId, sessionId)];
    if (severity) {
      conditions.push(eq(findingsTable.severity, severity as any));
    }
    const findings = await db
      .select()
      .from(findingsTable)
      .where(and(...conditions))
      .orderBy(findingsTable.severity, findingsTable.createdAt);
    res.json(findings);
  } catch (err) {
    req.log.error({ err }, "Failed to get findings");
    res.status(500).json({ error: "internal_error", message: "Failed to get findings" });
  }
});

export default router;
