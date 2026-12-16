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

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
}));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    success: true,
    message: "ExpenseIQ API is running.",
    environment: process.env.NODE_ENV || "development",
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

app.use("/api/auth", authRouter);
app.use("/api/transactions", transactionsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/budgets", budgetsRouter);
app.use("/api/overview", overviewRouter);
app.use("/api/savings-goals", savingsGoalsRouter);

app.use((error, _request, response, _next) => {
  console.error("ExpenseIQ API error:", error);
  response.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

app.use((request, response) => {
  response.status(404).json({
    success: false,
    message: "Route not found: " + request.method + " " + request.originalUrl,
  });
});

export default app;
