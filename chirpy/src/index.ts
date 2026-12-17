
import express from "express";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

import { config } from "./config.js";

import { handlerReadiness } from "./api/readiness.js";
import { handlerMetrics } from "./api/metrics.js";
import { handlerReset } from "./api/reset.js";
import {
  handlerCreateUser,
  handlerUpdateUser,
} from "./api/users.js";
import { handlerLogin } from "./api/login.js";
import { handlerRefresh } from "./api/refresh.js";
import { handlerRevoke } from "./api/revoke.js";
import { handlerPolkaWebhook } from "./api/polka.js";

import {
  handlerCreateChirp,
  handlerDeleteChirp,
  handlerGetAllChirps,
  handlerGetChirp,
} from "./api/chirps.js";

import { middlewareLogResponse } from "./middleware/logResponses.js";
import { middlewareMetricsInc } from "./middleware/metrics.js";
import { errorHandler } from "./middleware/errorHandler.js";

// Run database migrations before starting the server
const migrationClient = postgres(config.db.url, { max: 1 });

await migrate(
  drizzle(migrationClient),
  config.db.migrationConfig
);

await migrationClient.end();

// Create Express application
const app = express();

// Parse incoming JSON request bodies
app.use(express.json());

// Log non-OK responses
app.use(middlewareLogResponse);

// API endpoints
app.get("/api/healthz", handlerReadiness);

app.post("/api/users", handlerCreateUser);
app.put("/api/users", handlerUpdateUser);
app.post("/api/login", handlerLogin);
app.post("/api/refresh", handlerRefresh);
app.post("/api/revoke", handlerRevoke);

app.post("/api/chirps", handlerCreateChirp);
app.get("/api/chirps", handlerGetAllChirps);
app.get("/api/chirps/:chirpId", handlerGetChirp);
app.delete("/api/chirps/:chirpId", handlerDeleteChirp);

// Webhooks
app.post("/api/polka/webhooks", handlerPolkaWebhook);

// Admin endpoints
app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);

// Increment hits before serving static files
app.use("/app", middlewareMetricsInc);

// Serve static files
app.use("/app", express.static("./src/app"));

// Error-handling middleware must be last
app.use(errorHandler);

// Start server
app.listen(config.api.port, () => {
  console.log(
    `Server is running at http://localhost:${config.api.port}`
  );
});
