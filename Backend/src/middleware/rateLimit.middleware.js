const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';

// General API rate limiter
// In development, allow generous threshold (10,000 requests per 15 min) so normal local development,
// hot reloading, multi-tab usage, dashboard navigation, and live scores polling never trigger 429 lockouts.
// In production, maintain reasonable protection against resource abuse.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDev ? 10000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
  }
});

// Stricter limiter for authentication endpoints (login)
// In development, allow up to 100 attempts per 10 minutes.
// In production, keep robust protection (20 attempts per 10 min) against brute force.
// skipSuccessfulRequests: true ensures valid admin logins NEVER consume the rate-limiting allowance.
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: isDev ? 100 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: (req) => req.method === 'OPTIONS',
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 10 minutes'
  }
});

module.exports = {
  apiLimiter,
  authLimiter
};
