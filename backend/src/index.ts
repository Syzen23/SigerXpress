/**
 * SIGER-XPRESS Backend
 * =====================
 * Lightweight, synchronous API proxy between Frontend (Next.js)
 * and AI-Service (FastAPI).
 *
 * Architecture: Frontend :3000 → Backend :5000 → AI-Service :8000
 */

import express from "express";
import cors from "cors";

import healthRouter from "./routes/health";
import routeRouter from "./routes/route";
import warehouseRouter from "./routes/warehouse";
import vehicleRouter from "./routes/vehicle";
import forecastingRouter from "./routes/forecasting";
import { errorHandler } from "./middleware/errorHandler";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const PORT = parseInt(process.env.PORT || "5000", 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------
const app = express();

// --- Middleware ---
app.use(
  cors({
    origin: [
      CORS_ORIGIN,
      "http://localhost:3000",
      "http://frontend:3000",
    ],
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// --- API Routes (all under /api/v1) ---
app.use("/api/v1", healthRouter);
app.use("/api/v1", routeRouter);
app.use("/api/v1", warehouseRouter);
app.use("/api/v1", vehicleRouter);
app.use("/api/v1/demand", forecastingRouter);

// --- Global Error Handler (must be last) ---
app.use(errorHandler);

// ---------------------------------------------------------------------------
// Start Server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`[Siger-Xpress Backend] Server running on http://localhost:${PORT}`);
  console.log(`[Siger-Xpress Backend] API base path: /api/v1`);
  console.log(
    `[Siger-Xpress Backend] AI-Service URL: ${process.env.AI_SERVICE_URL || "http://localhost:8000"}`
  );
  console.log(`[Siger-Xpress Backend] CORS origin: ${CORS_ORIGIN}`);
});

export default app;
