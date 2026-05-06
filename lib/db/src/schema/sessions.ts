import {
  pgTable,
  text,
  integer,
  real,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sessionStatusEnum = pgEnum("session_status", [
  "pending",
  "running",
  "complete",
  "error",
]);

export const agentNameEnum = pgEnum("agent_name", [
  "architect",
  "coder",
  "complexity",
  "test_gen",
  "vision",
  "security",
  "patcher",
  "reviewer",
  "deployer",
]);

export const agentStatusEnum = pgEnum("agent_status", [
  "waiting",
  "running",
  "complete",
  "error",
  "skipped",
]);

export const findingSeverityEnum = pgEnum("finding_severity", [
  "critical",
  "high",
  "medium",
  "low",
  "info",
]);

export const sessionsTable = pgTable("sessions", {
  id: text("id").primaryKey(),
  repoName: text("repo_name").notNull(),
  repoUrl: text("repo_url"),
  status: sessionStatusEnum("status").notNull().default("pending"),
  currentAgent: agentNameEnum("current_agent"),
  progress: real("progress").notNull().default(0),
  errorMessage: text("error_message"),
  techStack: text("tech_stack").array(),
  fileCount: integer("file_count"),
  linesOfCode: integer("lines_of_code"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertSessionSchema = createInsertSchema(sessionsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessionsTable.$inferSelect;

export const agentStatesTable = pgTable("agent_states", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessionsTable.id, { onDelete: "cascade" }),
  agent: agentNameEnum("agent").notNull(),
  phase: integer("phase").notNull(),
  status: agentStatusEnum("status").notNull().default("waiting"),
  message: text("message"),
  durationMs: integer("duration_ms"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertAgentStateSchema = createInsertSchema(agentStatesTable);
export type InsertAgentState = z.infer<typeof insertAgentStateSchema>;
export type AgentState = typeof agentStatesTable.$inferSelect;

export const findingsTable = pgTable("findings", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessionsTable.id, { onDelete: "cascade" }),
  agent: text("agent").notNull(),
  severity: findingSeverityEnum("severity").notNull(),
  type: text("type").notNull(),
  cweId: text("cwe_id"),
  title: text("title").notNull(),
  description: text("description").notNull(),
  file: text("file"),
  line: integer("line"),
  patch: text("patch"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFindingSchema = createInsertSchema(findingsTable).omit({
  createdAt: true,
});
export type InsertFinding = z.infer<typeof insertFindingSchema>;
export type Finding = typeof findingsTable.$inferSelect;

export const reportsTable = pgTable("reports", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .unique()
    .references(() => sessionsTable.id, { onDelete: "cascade" }),
  mermaidDiagram: text("mermaid_diagram").notNull(),
  techSpec: text("tech_spec").notNull(),
  complexityReportJson: text("complexity_report_json").notNull(),
  testCoverageJson: text("test_coverage_json").notNull(),
  deployArtifactsJson: text("deploy_artifacts_json").notNull(),
  wcagReportJson: text("wcag_report_json").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({
  createdAt: true,
});
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;
