const isProduction = process.env.NODE_ENV === 'production';

// Secrets must come from the environment. A throwaway dev-only value is allowed
// outside production so local runs and tests work without extra setup.
const DEV_ONLY_SECRET = 'dev-only-insecure-secret-do-not-use-in-production';

function requireSecret(name) {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) {
    throw new Error(`${name} must be set when NODE_ENV=production`);
  }
  return DEV_ONLY_SECRET;
}

const parseList = (value) =>
  (value || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

// Allowed browser origins (exact match only), all environment-driven:
//   FRONTEND_URL     production frontend origin (e.g. the Render static site)
//   ALLOWED_ORIGINS  optional comma-separated extra exact origins (e.g. a preview URL)
//   ALLOW_LOCALHOST  'true'/'false'; defaults to true outside production
function getAllowedOrigins() {
  const origins = new Set([...parseList(process.env.FRONTEND_URL), ...parseList(process.env.ALLOWED_ORIGINS)]);
  const allowLocalhost = process.env.ALLOW_LOCALHOST
    ? process.env.ALLOW_LOCALHOST === 'true'
    : !isProduction;
  if (allowLocalhost) {
    ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000',
     'http://127.0.0.1:5173', 'http://127.0.0.1:5174'].forEach((o) => origins.add(o));
  }
  return origins;
}

module.exports = {
  isProduction,
  getJwtSecret: () => requireSecret('JWT_SECRET'),
  getCookieSecret: () => requireSecret('COOKIE_SECRET'),
  getAllowedOrigins
};
