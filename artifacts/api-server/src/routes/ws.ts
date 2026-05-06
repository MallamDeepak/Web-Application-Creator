import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { agentStatesTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// Store active WebSocket connections per session
const sessionClients = new Map<string, Set<Response>>();

export function broadcastAgentProgress(
  sessionId: string,
  payload: Record<string, unknown>
) {
  const clients = sessionClients.get(sessionId);
  if (!clients) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(data);
    } catch {
      clients.delete(res);
    }
  }
}

// Server-Sent Events endpoint (fallback for environments where WS proxy isn't available)
router.get("/ws/:sessionId", async (req: Request, res: Response) => {
  const { sessionId } = req.params;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  // Register client
  if (!sessionClients.has(sessionId)) {
    sessionClients.set(sessionId, new Set());
  }
  sessionClients.get(sessionId)!.add(res);

  // Send current state immediately
  try {
    const [session] = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.id, sessionId));
    const agents = await db
      .select()
      .from(agentStatesTable)
      .where(eq(agentStatesTable.sessionId, sessionId));

    if (session) {
      res.write(
        `data: ${JSON.stringify({
          event: "session_state",
          sessionId,
          session: { ...session, techStack: session.techStack ?? [] },
          agents,
        })}\n\n`
      );
    }
  } catch {
    // ignore
  }

  // Heartbeat every 15s
  const heartbeat = setInterval(() => {
    try {
      res.write(`data: ${JSON.stringify({ event: "heartbeat", sessionId })}\n\n`);
    } catch {
      clearInterval(heartbeat);
    }
  }, 15000);

  req.on("close", () => {
    clearInterval(heartbeat);
    sessionClients.get(sessionId)?.delete(res);
  });
});

export default router;
