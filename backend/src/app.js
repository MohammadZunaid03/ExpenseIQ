import activityRouter from "./routes/activityHistory.js";
import { activityMongo } from "./config/mongodb.js";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { checkDatabaseConnection } from "./config/database.js";
import authRouter from "./routes/auth.js";
import transactionsRouter from "./routes/transactions.js";
import categoriesRouter from "./routes/categories.js";
import budgetsRouter from "./routes/budgets.js";
import overviewRouter from "./routes/overview.js";
import savingsGoalsRouter from "./routes/savingsGoals.js";
import { getJwtSecret } from "./utils/tokens.js";

if (process.env.NODE_ENV === "production") {
  if (!process.env.CLIENT_ORIGIN) throw new Error("CLIENT_ORIGIN must be configured in production.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be configured in production.");
  getJwtSecret();
}

const app = express();

const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 10) {
  throw new Error("TRUST_PROXY_HOPS must be an integer between 0 and 10.");
}
app.set("trust proxy", trustProxyHops);

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || (process.env.NODE_ENV === "production" ? false : "http://localhost:5176"),
}));
app.use(express.json({ limit: "1mb" }));

export function getDeploymentEnvironment(env = process.env) {
  const appEnv = typeof env.APP_ENV === "string" ? env.APP_ENV.trim() : "";
  return appEnv || env.NODE_ENV || "development";
}

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    success: true,
    message: "ExpenseIQ API is running.",
    environment: getDeploymentEnvironment(),
  });
});

app.get("/api/health/database", async (_request, response) => {
  try {
    const database = await checkDatabaseConnection();
    if (!database.configured) {
      return response.status(503).json({
        success: false,
        message: "Database is not configured. Add DATABASE_URL to the backend environment.",
        database,
      });
    }

    return response.status(200).json({ success: true, database });
  } catch {
    return response.status(503).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

app.get("/api/health/activity", async (_request, response) => {
  const activity = await activityMongo.health();
  return response.status(activity.connected ? 200 : 503).json({ success: activity.connected, activity });
});

app.use("/api/activity", activityRouter);
app.use("/api/auth", authRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/budgets", budgetsRouter);
app.use("/api/overview", overviewRouter);
app.use("/api/savings-goals", savingsGoalsRouter);

app.use((error, _request, response, _next) => {
  console.error("ExpenseIQ API error:", {
    name: error?.name || "Error",
    code: error?.code || "INTERNAL_ERROR",
  });
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return response.status(400).json({ success: false, message: "Request body must contain valid JSON." });
  }
  response.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

app.use((request, response) => {
  response.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

export default app;

