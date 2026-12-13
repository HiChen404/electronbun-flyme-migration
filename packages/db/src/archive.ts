import type { Database } from "bun:sqlite";
import { desc } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";

import * as schema from "./schema";

export interface StoredReport {
  created: number;
  data: string;
  id: string;
}

export type ArchiveDatabase = BunSQLiteDatabase<typeof schema> & {
  $client: Database;
};

/**
 * Small repository for migration reports. The API deliberately stores opaque
 * JSON: the report shape belongs to the migration domain, not to the database
 * layer, and can evolve without rewriting every item row.
 */
export function createArchiveStore(database: ArchiveDatabase) {
  return {
    all(): StoredReport[] {
      return database
        .select()
        .from(schema.archiveReports)
        .orderBy(desc(schema.archiveReports.created))
        .all();
    },
    clear() {
      database.delete(schema.archiveReports).run();
      database.$client.exec("PRAGMA wal_checkpoint(TRUNCATE); VACUUM;");
    },
    write(report: StoredReport) {
      database
        .insert(schema.archiveReports)
        .values(report)
        .onConflictDoUpdate({
          set: { created: report.created, data: report.data },
          target: schema.archiveReports.id,
        })
        .run();
    },
  };
}
