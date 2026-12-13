import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * A single remembered Flyme session. The cookies are opaque JSON because the
 * WebKit cookie model is the source of truth; the database only stores and
 * restores it.
 */
export const flymeSession = sqliteTable("flyme_session", {
  account: text("account"),
  cookies: text("cookies").notNull(),
  id: text("id").primaryKey(),
  updatedAt: integer("updated_at").notNull(),
});
