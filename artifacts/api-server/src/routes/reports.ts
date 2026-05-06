import { Router } from "express";
import { db } from "@workspace/db";
import { sessionsTable, findingsTable, reportsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/reports/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  try {
    const [session] = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.id, sessionId));
    if (!session) {
      return res.status(404).json({ error: "not_found", message: "Session not found" });
    }

    const [report] = await db
      .select()
      .from(reportsTable)
      .where(eq(reportsTable.sessionId, sessionId));

    if (!report) {
      return res.status(404).json({ error: "not_found", message: "Report not yet generated" });
    }

    const findings = await db
      .select()
      .from(findingsTable)
      .where(eq(findingsTable.sessionId, sessionId));

    res.json({
      sessionId,
      session: { ...session, techStack: session.techStack ?? [] },
      mermaidDiagram: report.mermaidDiagram,
      techSpec: report.techSpec,
      complexityReport: JSON.parse(report.complexityReportJson),
      testCoverage: JSON.parse(report.testCoverageJson),
      findings,
      deployArtifacts: JSON.parse(report.deployArtifactsJson),
      wcagReport: JSON.parse(report.wcagReportJson),
      createdAt: report.createdAt,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get report");
    res.status(500).json({ error: "internal_error", message: "Failed to get report" });
  }
});

export default router;
