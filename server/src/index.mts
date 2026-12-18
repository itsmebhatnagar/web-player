if (!process.env.VERCEL) {
  await import("dotenv/config");
}
import { existsSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { initSaavnSdk } from "./config/saavn.js";
import musicRouter from "./routes/music.js";
import userRouter from "./routes/user.js";
import { getRawStore, storageBackend } from "./storage/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST = path.resolve(__dirname, "../../dist");

initSaavnSdk();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "paradox-jiosaavn-backend",
    storage: storageBackend(),
    timestamp: new Date().toISOString(),
  });
});

function isAllowedImageHost(hostname: string): boolean {
  return hostname === "c.saavncdn.com" || hostname.endsWith(".saavncdn.com") || hostname === "www.jiosaavn.com";
}

app.get("/api/image", async (req: Request, res: Response) => {
  const raw = typeof req.query.url === "string" ? req.query.url : "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    res.status(400).json({ error: "Invalid image URL" });
    return;
  }
  if (target.protocol !== "https:" || !isAllowedImageHost(target.hostname)) {
    res.status(400).json({ error: "Image host not allowed" });
    return;
  }
  try {
    const upstream = await fetch(target, { headers: { Accept: "image/*" } });
    const type = upstream.headers.get("content-type") ?? "";
    if (!upstream.ok || !type.startsWith("image/")) {
      res.status(502).end();
      return;
    }
    res.set("Content-Type", type);
    res.set("Cache-Control", "public, max-age=86400");
    res.send(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.status(502).end();
  }
});

const STREAM_HOST = "saavncdn.com";

app.get("/api/stream", async (req: Request, res: Response) => {
  const raw = typeof req.query.url === "string" ? req.query.url : "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    res.status(400).json({ error: "Invalid stream URL" });
    return;
  }
  if (
    target.protocol !== "https:" ||
    (target.hostname !== STREAM_HOST && !target.hostname.endsWith(`.${STREAM_HOST}`))
  ) {
    res.status(400).json({ error: "Stream host not allowed" });
    return;
  }
  try {
    const headers: Record<string, string> = {};
    if (typeof req.headers.range === "string") headers.Range = req.headers.range;
    const upstream = await fetch(target, { headers });
    if (!upstream.ok && upstream.status !== 206) {
      res.status(502).end();
      return;
    }
    res.status(upstream.status);
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name);
      if (value) res.set(name, value);
    }
    res.set("Cache-Control", "no-store");
    if (!upstream.body) {
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body as unknown as import("node:stream/web").ReadableStream).pipe(res);
  } catch {
    res.status(502).end();
  }
});

app.use("/api", musicRouter);
app.use("/api", userRouter);

// Local/standalone production: serve the built frontend from the same origin, with SPA fallback.
if (!process.env.VERCEL && existsSync(path.join(FRONTEND_DIST, "index.html"))) {
  app.use(express.static(FRONTEND_DIST, { index: false, maxAge: "1h" }));
  app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
    res.sendFile(path.join(FRONTEND_DIST, "index.html"));
  });
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("[API Error]", err);
  res.status(500).json({ error: message });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Paradox backend listening on http://localhost:${PORT} (storage: ${storageBackend()})`);
    void getRawStore().catch((err) => {
      console.error("Storage initialisation failed:", err);
    });
  });
}

export default app;
