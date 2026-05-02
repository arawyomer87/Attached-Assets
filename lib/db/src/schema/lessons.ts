import { pgTable, text, timestamp, jsonb, boolean, uuid } from "drizzle-orm/pg-core";

export const lessonsTable = pgTable("lessons", {
  id: uuid("id").primaryKey().defaultRandom(),
  storyTitle: text("story_title").notNull(),
  storySummary: text("story_summary").notNull(),
  subject: text("subject").notNull(),
  gradeLevel: text("grade_level").notNull(),
  storyType: text("story_type").notNull(),
  scenes: jsonb("scenes").notNull(),
  isFallback: boolean("is_fallback").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Lesson = typeof lessonsTable.$inferSelect;
export type InsertLesson = typeof lessonsTable.$inferInsert;
