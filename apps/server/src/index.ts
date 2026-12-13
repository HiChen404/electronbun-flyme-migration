import { desktopOrigins, env } from "@flyme-archive/env/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { migrationRoutes } from "./flyme";

const app = new Hono({ strict: false });

app.use(logger());
app.use(
  "/*",
  cors({
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    origin: [env.CORS_ORIGIN, ...desktopOrigins],
  })
);

app.get("/", (c) => c.text("OK"));

app.get("/api/flyme/health", (c) => c.text("flyme-archive-v2"));
app.route("/api/flyme", migrationRoutes());

app.notFound((c) => c.json({ error: "Not Found" }, 404));

app.onError((error, c) => {
  if (env.NODE_ENV === "development") {
    console.error(error);
  } else {
    console.error(error.name);
  }
  return c.json({ error: "Internal Server Error" }, 500);
});

export default app;
