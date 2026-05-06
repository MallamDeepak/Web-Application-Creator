import { Router } from "express";
import { db } from "@workspace/db";
import {
  sessionsTable,
  agentStatesTable,
  findingsTable,
  reportsTable,
} from "@workspace/db";
import { eq, count, avg, sum, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { CreateSessionBody, GetSessionParams } from "@workspace/api-zod";

const router = Router();

const AGENT_PHASES: Record<string, number> = {
  architect: 1,
  coder: 2,
  complexity: 2,
  test_gen: 3,
  vision: 3,
  security: 4,
  patcher: 4,
  reviewer: 4,
  deployer: 5,
};

const ALL_AGENTS = [
  "architect",
  "coder",
  "complexity",
  "test_gen",
  "vision",
  "security",
  "patcher",
  "reviewer",
  "deployer",
] as const;

router.get("/sessions", async (req, res) => {
  try {
    const sessions = await db
      .select()
      .from(sessionsTable)
      .orderBy(sql`${sessionsTable.createdAt} DESC`);
    res.json(
      sessions.map((s) => ({
        ...s,
        techStack: s.techStack ?? [],
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list sessions");
    res.status(500).json({ error: "internal_error", message: "Failed to list sessions" });
  }
});

router.post("/sessions", async (req, res) => {
  const parse = CreateSessionBody.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: "validation_error", message: parse.error.message });
  }
  const { repoName, repoUrl, sourceType } = parse.data;
  const id = randomUUID();

  try {
    const [session] = await db
      .insert(sessionsTable)
      .values({
        id,
        repoName,
        repoUrl: repoUrl ?? null,
        status: "pending",
        progress: 0,
        techStack: [],
      })
      .returning();

    await db.insert(agentStatesTable).values(
      ALL_AGENTS.map((agent) => ({
        id: randomUUID(),
        sessionId: id,
        agent,
        phase: AGENT_PHASES[agent],
        status: "waiting" as const,
        message: null,
      }))
    );

    res.status(201).json({ ...session, techStack: session.techStack ?? [] });
  } catch (err) {
    req.log.error({ err }, "Failed to create session");
    res.status(500).json({ error: "internal_error", message: "Failed to create session" });
  }
});

router.get("/sessions/stats", async (req, res) => {
  try {
    const [totals] = await db
      .select({
        total: count(),
        pending: sum(sql`CASE WHEN ${sessionsTable.status} = 'pending' THEN 1 ELSE 0 END`).mapWith(Number),
        running: sum(sql`CASE WHEN ${sessionsTable.status} = 'running' THEN 1 ELSE 0 END`).mapWith(Number),
        complete: sum(sql`CASE WHEN ${sessionsTable.status} = 'complete' THEN 1 ELSE 0 END`).mapWith(Number),
        error: sum(sql`CASE WHEN ${sessionsTable.status} = 'error' THEN 1 ELSE 0 END`).mapWith(Number),
      })
      .from(sessionsTable);

    const [findingsTotals] = await db
      .select({
        totalFindings: count(),
        criticalFindings: sum(
          sql`CASE WHEN ${findingsTable.severity} = 'critical' THEN 1 ELSE 0 END`
        ).mapWith(Number),
      })
      .from(findingsTable);

    res.json({
      total: totals.total,
      pending: totals.pending ?? 0,
      running: totals.running ?? 0,
      complete: totals.complete ?? 0,
      error: totals.error ?? 0,
      avgDurationMs: 0,
      totalFindings: findingsTotals.totalFindings ?? 0,
      criticalFindings: findingsTotals.criticalFindings ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get session stats");
    res.status(500).json({ error: "internal_error", message: "Failed to get session stats" });
  }
});

router.get("/sessions/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const [session] = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.id, id));
    if (!session) {
      return res.status(404).json({ error: "not_found", message: "Session not found" });
    }
    res.json({ ...session, techStack: session.techStack ?? [] });
  } catch (err) {
    req.log.error({ err }, "Failed to get session");
    res.status(500).json({ error: "internal_error", message: "Failed to get session" });
  }
});

router.get("/sessions/:id/agents", async (req, res) => {
  const { id } = req.params;
  try {
    const agents = await db
      .select()
      .from(agentStatesTable)
      .where(eq(agentStatesTable.sessionId, id))
      .orderBy(agentStatesTable.phase);
    res.json(agents);
  } catch (err) {
    req.log.error({ err }, "Failed to get agent states");
    res.status(500).json({ error: "internal_error", message: "Failed to get agent states" });
  }
});

export default router;
