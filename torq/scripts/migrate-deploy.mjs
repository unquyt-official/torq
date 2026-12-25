// Runs `prisma migrate deploy`, retrying when the database is momentarily out
// of connections (Supabase's session pool is small). Used by `npm run vercel-build`.
import { spawnSync } from "node:child_process";

const BUSY = /EMAXCONNSESSION|max clients reached|too many clients|timed out|P1001|P1017/i;
const TRIES = 6;

for (let i = 1; i <= TRIES; i++) {
  const r = spawnSync("npx", ["prisma", "migrate", "deploy"], { encoding: "utf8", shell: true });
  process.stdout.write(r.stdout ?? "");
  process.stderr.write(r.stderr ?? "");
  if (r.status === 0) process.exit(0);
  const out = `${r.stdout}\n${r.stderr}`;
  if (!BUSY.test(out) || i === TRIES) process.exit(r.status ?? 1);
  const wait = 10 * i;
  console.log(`Database busy, retrying migrations in ${wait}s (attempt ${i + 1} of ${TRIES})...`);
  await new Promise((res) => setTimeout(res, wait * 1000));
}
