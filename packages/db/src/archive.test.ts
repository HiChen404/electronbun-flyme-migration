import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";

import { createArchiveStore } from "./archive";
import * as schema from "./schema";

function memoryDatabase() {
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    CREATE TABLE archive_reports (
      created integer NOT NULL,
      data text NOT NULL,
      id text PRIMARY KEY NOT NULL
    );
    CREATE INDEX archive_reports_created_idx ON archive_reports (created);
  `);
  return drizzle(sqlite, { schema });
}

test("stores reports newest first and updates an existing task", () => {
  const store = createArchiveStore(memoryDatabase());

  store.write({ created: 1, data: '{"total":1}', id: "first" });
  store.write({ created: 2, data: '{"total":2}', id: "second" });
  store.write({ created: 2, data: '{"total":3}', id: "second" });

  expect(store.all().map((row) => [row.id, row.data])).toEqual([
    ["second", '{"total":3}'],
    ["first", '{"total":1}'],
  ]);

  store.clear();
  expect(store.all()).toEqual([]);
});
