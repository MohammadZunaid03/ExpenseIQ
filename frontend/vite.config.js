import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiBaseUrl = process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL;

  if (mode === "production") {
    if (!apiBaseUrl) {
      throw new Error("VITE_API_BASE_URL must be set to the deployed ExpenseIQ API URL for production builds.");
    }

    let parsedApiUrl;
    try {
      parsedApiUrl = new URL(apiBaseUrl);
    } catch {
      throw new Error("VITE_API_BASE_URL must be a valid absolute HTTPS URL ending in /api.");
    }

    if (parsedApiUrl.protocol !== "https:" || parsedApiUrl.hostname === "localhost" || !parsedApiUrl.pathname.replace(/\/$/, "").endsWith("/api")) {
      throw new Error("VITE_API_BASE_URL must be a deployed HTTPS URL ending in /api (localhost is not allowed in production).");
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5176,
      host: "127.0.0.1",
      strictPort: true,
    },
  };
});
