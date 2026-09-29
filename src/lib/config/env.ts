const asNumber = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const splitList = (value: string | undefined, fallback: string[]) =>
  value ? value.split(",").map((item) => item.trim()).filter(Boolean) : fallback;

export const env = {
  appName: process.env.CMS_APP_NAME ?? "Northstar CMS",
  appUrl: process.env.CMS_APP_URL ?? "http://localhost:3000",
  adminHost: process.env.CMS_ADMIN_HOST ?? "localhost",
  adminPort: asNumber(process.env.CMS_ADMIN_PORT, 3000),
  databaseUrl: process.env.CMS_DATABASE_URL ?? "file:./dev.db",
  jwtSecret: process.env.CMS_JWT_SECRET ?? "dev-secret",
  demoRoleAuthEnabled: process.env.CMS_ENABLE_DEMO_ROLE === "true" && process.env.NODE_ENV !== "production",
  allowedOrigins: splitList(process.env.CMS_ALLOWED_ORIGINS, [
    "http://localhost:3000",
  ]),
  defaultLocale: process.env.CMS_DEFAULT_LOCALE ?? "en",
  timezone: process.env.CMS_TIMEZONE ?? "America/Los_Angeles",
  uploadProvider: process.env.CMS_UPLOAD_PROVIDER ?? "local",
  uploadDir: process.env.CMS_UPLOAD_DIR ?? "public/uploads",
  authRateLimitPerMinute: asNumber(
    process.env.CMS_RATE_LIMIT_AUTH_PER_MINUTE,
    10,
  ),
  writeRateLimitPerMinute: asNumber(
    process.env.CMS_RATE_LIMIT_WRITE_PER_MINUTE,
    30,
  ),
  emailFrom: process.env.CMS_EMAIL_FROM ?? "noreply@example.com",
  emailProvider: process.env.CMS_EMAIL_PROVIDER ?? "console",
  oauth: {
    google: {
      clientId: process.env.CMS_GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.CMS_GOOGLE_CLIENT_SECRET ?? "",
    },
    github: {
      clientId: process.env.CMS_GITHUB_CLIENT_ID ?? "",
      clientSecret: process.env.CMS_GITHUB_CLIENT_SECRET ?? "",
    },
  },
} as const;

export type EnvConfig = typeof env;
