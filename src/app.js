const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const { authRoutes, requireUser } = require("./auth");
const { noteRoutes } = require("./notes");

/** Builds the API. `logStream` gets one line for each request. */
function createApp({ store, jwtSecret, tokenLifetime = "1h", allowedOrigin = false, logStream = process.stdout }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: allowedOrigin }));
  app.use(morgan(":method :url :status", { stream: logStream }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (req, res) => res.json({ status: "ok" }));
  app.use("/auth", authRoutes({ store, jwtSecret, tokenLifetime }));
  app.use("/notes", requireUser({ jwtSecret }), noteRoutes({ store }));
  app.all("*", (req, res) => res.status(404).json({ error: "No such route" }));

  // Express knows an error handler by its four parameters.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status || 500;
    return res.status(status).json({ error: status < 500 ? error.message : "Something went wrong" });
  });
  return app;
}

module.exports = { createApp };
