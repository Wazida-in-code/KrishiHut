import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

app.use(express.json());

// CORS: only the configured frontend origin, credentials enabled (docs/08 §9)
app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Health check (docs/09 Phase 1)
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "OK",
    data: { status: "healthy", timestamp: new Date().toISOString() },
  });
});

// 404 handler — consistent JSON shape (docs/06 §1)
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Central error handler — consistent JSON shape (docs/02 ER-001)
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
);

app.listen(PORT, () => {
  console.log(`KrishiHut API listening on http://localhost:${PORT}`);
});
