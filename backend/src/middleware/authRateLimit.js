import { rateLimit } from "express-rate-limit";

export function createAuthRateLimiter({ limit, windowMs }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many authentication attempts. Try again later.",
    },
  });
}

