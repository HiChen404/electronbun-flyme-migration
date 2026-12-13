import { eq } from "drizzle-orm";

import type { ArchiveDatabase } from "./archive";
import { flymeSession } from "./schema/session";

export interface SessionCookie {
  domain: string;
  expires?: number | null;
  httpOnly?: boolean;
  name: string;
  path: string;
  secure?: boolean;
  value: string;
}

export interface StoredSession {
  account?: string;
  cookies: SessionCookie[];
  updatedAt: number;
}

const id = "current";

function isCookie(value: unknown): value is SessionCookie {
  if (!value || typeof value !== "object") {
    return false;
  }
  const cookie = value as Record<string, unknown>;
  return (
    typeof cookie.name === "string" &&
    cookie.name.length > 0 &&
    typeof cookie.value === "string" &&
    typeof cookie.domain === "string" &&
    cookie.domain.length > 0 &&
    typeof cookie.path === "string"
  );
}

export function parseSessionCookies(value: unknown): SessionCookie[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isCookie).map((cookie) => ({
    domain: cookie.domain,
    ...(typeof cookie.expires === "number"
      ? { expires: cookie.expires }
      : cookie.expires === null
        ? { expires: null }
        : {}),
    ...(typeof cookie.httpOnly === "boolean"
      ? { httpOnly: cookie.httpOnly }
      : {}),
    name: cookie.name,
    path: cookie.path || "/",
    ...(typeof cookie.secure === "boolean" ? { secure: cookie.secure } : {}),
    value: cookie.value,
  }));
}

export function isExpired(cookie: SessionCookie) {
  return (
    typeof cookie.expires === "number" && cookie.expires * 1000 <= Date.now()
  );
}

export function createSessionStore(database: ArchiveDatabase) {
  return {
    clear() {
      database.delete(flymeSession).where(eq(flymeSession.id, id)).run();
    },
    get(): StoredSession | undefined {
      const row = database
        .select()
        .from(flymeSession)
        .where(eq(flymeSession.id, id))
        .get();
      if (!row) {
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(row.cookies);
      } catch {
        return;
      }
      const cookies = parseSessionCookies(parsed).filter(
        (cookie) => !isExpired(cookie)
      );
      if (!cookies.length) {
        database.delete(flymeSession).where(eq(flymeSession.id, id)).run();
        return;
      }
      return {
        ...(row.account ? { account: row.account } : {}),
        cookies,
        updatedAt: row.updatedAt,
      };
    },
    save(session: StoredSession) {
      const cookies = parseSessionCookies(session.cookies).filter(
        (cookie) => !isExpired(cookie)
      );
      if (!cookies.length) {
        return false;
      }
      database
        .insert(flymeSession)
        .values({
          account: session.account ?? null,
          cookies: JSON.stringify(cookies),
          id,
          updatedAt: session.updatedAt,
        })
        .onConflictDoUpdate({
          set: {
            account: session.account ?? null,
            cookies: JSON.stringify(cookies),
            updatedAt: session.updatedAt,
          },
          target: flymeSession.id,
        })
        .run();
      return true;
    },
  };
}
