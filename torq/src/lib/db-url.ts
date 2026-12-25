/**
 * The database URL for app requests. Supabase's session pool (port 5432) only
 * allows ~15 clients and fills up under serverless traffic, so requests use the
 * transaction pool (6543) on the same host, with pgbouncer-safe settings.
 * Migrations keep using DIRECT_URL. Set DB_SESSION_POOL=1 to opt out.
 */
export function runtimeDatabaseUrl(
  raw = process.env.DATABASE_URL,
): string | undefined {
  if (!raw || process.env.DB_SESSION_POOL === "1") return raw;
  try {
    const u = new URL(raw);
    if (!u.hostname.endsWith(".pooler.supabase.com")) return raw;
    if (u.port === "5432" || u.port === "") u.port = "6543";
    if (u.port !== "6543") return raw;
    u.searchParams.set("pgbouncer", "true");
    // A page runs several queries at once; with only 1 connection they queue
    // and time out. The transaction pool shares server connections, so a few
    // client connections per server instance are safe.
    u.searchParams.set("connection_limit", process.env.VERCEL ? "3" : "5");
    u.searchParams.set("pool_timeout", "20");
    return u.toString();
  } catch {
    return raw;
  }
}
