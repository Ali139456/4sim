/**
 * Whether the server route /api/sync can work: it needs the Supabase URL, the server-only
 * secret key and demo mode on. Worked out at build time (next.config.ts) and passed to the
 * browser as the boolean NEXT_PUBLIC_SERVER_SYNC; the key itself never leaves the server.
 */
export function serverSyncConfigured(
  env: Record<string, string | undefined>,
): boolean {
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY) &&
      env.DEMO_MODE !== "off",
  );
}

/** Client side: call /api/sync only when the build said it is configured. */
export const serverSyncEnabled = process.env.NEXT_PUBLIC_SERVER_SYNC === "1";
