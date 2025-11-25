import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("student"), // "admin" or "student"
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  shortUrl: text("short_url").notNull().unique(),
  adminId: varchar("admin_id").notNull(),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const participants = pgTable("participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  username: text("username").notNull(),
  deviceId: text("device_id").notNull(),
  code: text("code").default(""),
  language: text("language").default("python"),
  status: text("status").default("idle"), // "idle", "writing", "running"
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const problems = pgTable("problems", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  instructions: text("instructions").notNull(),
  sampleInput: text("sample_input"),
  sampleOutput: text("sample_output"),
  difficulty: text("difficulty").notNull(), // "Easy", "Medium", "Hard"
  category: text("category").notNull(),
  constraints: jsonb("constraints"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const codeExecutions = pgTable("code_executions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  participantId: varchar("participant_id").notNull(),
  code: text("code").notNull(),
  language: text("language").notNull(),
  output: text("output"),
  error: text("error"),
  executionTime: integer("execution_time"), // in milliseconds
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
});

export const insertSessionSchema = createInsertSchema(sessions).pick({
  adminId: true,
});

export const insertParticipantSchema = createInsertSchema(participants).pick({
  sessionId: true,
  username: true,
  deviceId: true,
});

export const insertProblemSchema = createInsertSchema(problems).pick({
  title: true,
  description: true,
  instructions: true,
  sampleInput: true,
  sampleOutput: true,
  difficulty: true,
  category: true,
  constraints: true,
});

export const insertCodeExecutionSchema = createInsertSchema(codeExecutions).pick({
  participantId: true,
  code: true,
  language: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;

export type Participant = typeof participants.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;

export type Problem = typeof problems.$inferSelect;
export type InsertProblem = z.infer<typeof insertProblemSchema>;

export type CodeExecution = typeof codeExecutions.$inferSelect;
export type InsertCodeExecution = z.infer<typeof insertCodeExecutionSchema>;
