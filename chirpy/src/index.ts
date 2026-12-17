import express from "express";

import { handlerReadiness } from "./api/readiness.js";
import { handlerMetrics } from "./api/metrics.js";
import { handlerReset } from "./api/reset.js";
import { handlerValidateChirp } from "./api/validateChirp.js";

import { middlewareLogResponse } from "./middleware/logResponses.js";
import { middlewareMetricsInc } from "./middleware/metrics.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = 8080;

// Parse incoming JSON request bodies
app.use(express.json());

// Log non-OK responses
app.use(middlewareLogResponse);

// API endpoints
app.get("/api/healthz", handlerReadiness);
app.post("/api/validate_chirp", handlerValidateChirp);

// Admin endpoints
app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);

// Increment hits before serving static files
app.use("/app", middlewareMetricsInc);

// Serve static files
app.use("/app", express.static("./src/app"));

// Error-handling middleware must be last
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
