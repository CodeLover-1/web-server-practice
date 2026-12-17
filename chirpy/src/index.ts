import express from "express";

import { handlerReadiness } from "./api/readiness.js";
import { handlerMetrics } from "./api/metrics.js";
import { handlerReset } from "./api/reset.js";

import { middlewareLogResponse } from "./middleware/logResponses.js";
import { middlewareMetricsInc } from "./middleware/metrics.js";

const app = express();
const PORT = 8080;

// Log non-OK responses
app.use(middlewareLogResponse);

// API readiness endpoint
app.get("/api/healthz", handlerReadiness);

// Admin endpoints
app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);

// Increment hits before serving static files
app.use("/app", middlewareMetricsInc);

// Serve static files
app.use("/app", express.static("./src/app"));

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});