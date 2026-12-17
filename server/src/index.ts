import "dotenv/config";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { initSaavnSdk } from "./config/saavn.js";
import musicRouter from "./routes/music.js";
import userRouter from "./routes/user.js";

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
    service: "pulsebox-jiosaavn-backend",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", musicRouter);
app.use("/api", userRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("[API Error]", err);
  res.status(500).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Pulsebox backend listening on http://localhost:${PORT}`);
});
