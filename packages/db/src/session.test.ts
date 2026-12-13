import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";

import * as schema from "./schema";
import { createSessionStore, parseSessionCookies } from "./session";

function memoryDatabase() {
  const sqlite = new Database(":memory:");
  sqlite.exec(`
    CREATE TABLE flyme_session (
      account text,
      cookies text NOT NULL,
      id text PRIMARY KEY NOT NULL,
      updated_at integer NOT NULL
    );
  `);
  return drizzle(sqlite, { schema });
}

const cookie = {
  domain: ".flyme.cn",
  name: "_utoken",
  path: "/",
  secure: true,
  value: "example",
};

test("stores, updates and clears the remembered session", () => {
  const store = createSessionStore(memoryDatabase());

  expect(store.get()).toBeUndefined();
  expect(
    store.save({ account: "first", cookies: [cookie], updatedAt: 1 })
  ).toBe(true);
  expect(store.get()).toMatchObject({
    account: "first",
    cookies: [{ name: "_utoken", value: "example" }],
  });

  store.save({ account: "second", cookies: [cookie], updatedAt: 2 });
  expect(store.get()?.account).toBe("second");

  store.clear();
  expect(store.get()).toBeUndefined();
});

test("ignores expired and malformed cookies", () => {
  const store = createSessionStore(memoryDatabase());
  expect(
    store.save({
      cookies: [{ ...cookie, expires: Math.floor(Date.now() / 1000) - 10 }],
      updatedAt: 1,
    })
  ).toBe(false);
  expect(
    parseSessionCookies([{ domain: "flyme.cn", name: "", value: "x" }])
  ).toEqual([]);
  expect(parseSessionCookies("not-an-array")).toEqual([]);
});
