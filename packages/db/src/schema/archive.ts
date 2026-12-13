import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Each migration task is stored as a JSON document. The report is the source of
 * truth for resuming, conflict handling and the history view; keeping the
 * per-item detail in JSON avoids a second schema just for audit data.
 */
export const archiveReports = sqliteTable(
  "archive_reports",
  {
    created: integer("created").notNull(),
    data: text("data").notNull(),
    id: text("id").primaryKey(),
  },
  (table) => [index("archive_reports_created_idx").on(table.created)]
);
