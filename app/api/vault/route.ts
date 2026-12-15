import { neon } from "@neondatabase/serverless";
import { createHash, timingSafeEqual } from "node:crypto";
import { isEnvelope } from "@/lib/practice/vault";

/**
 * The studio vault in Neon (table studio_vault, one row id = 'studio').
 *
 *   GET  (no token)    → { exists }                       tells a new browser there is a vault to unlock
 *   GET  (x-gaia-sync) → { exists, envelope, savedAt }    only when the token matches
 *   PUT  (x-gaia-sync) { envelope, savedAt } → saves      the first save registers the token
 *
 * Only the encrypted envelope and SHA-256(token) are stored. Plaintext never reaches this server.
 */
export const dynamic = "force-dynamic";

const ID = "studio";
const MAX_BYTES = 5_000_000;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function tokenOf(req: Request): string | null {
  const t = req.headers.get("x-gaia-sync");
  return t && /^[0-9a-f]{64}$/.test(t) ? t : null;
}

type Row = { envelope: unknown; auth_hash: string; saved_at: string | number };

async function load(): Promise<Row | null> {
  const rows =
    (await db()`select envelope, auth_hash, saved_at from studio_vault where id = ${ID}`) as Row[];
  return rows[0] ?? null;
}

const noStore = { headers: { "cache-control": "no-store" } };

export async function GET(req: Request) {
  try {
    const row = await load();
    if (!row) return Response.json({ exists: false }, noStore);
    const t = tokenOf(req);
    if (!t) return Response.json({ exists: true }, noStore);
    if (!same(sha(t), row.auth_hash))
      return Response.json(
        { exists: true, error: "wrong-password" },
        { status: 401 },
      );
    return Response.json(
      { exists: true, envelope: row.envelope, savedAt: Number(row.saved_at) },
      noStore,
    );
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  const t = tokenOf(req);
  if (!t)
    return Response.json({ error: "Missing sync token" }, { status: 401 });
  const text = await req.text();
  if (text.length > MAX_BYTES)
    return Response.json({ error: "Vault too large" }, { status: 413 });
  let body: { envelope?: unknown; savedAt?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  if (!isEnvelope(body.envelope) || typeof body.savedAt !== "number") {
    return Response.json({ error: "Not a Gaia vault" }, { status: 400 });
  }
  try {
    const row = await load();
    const env = JSON.stringify(body.envelope);
    if (!row) {
      await db()`insert into studio_vault (id, envelope, auth_hash, saved_at)
                 values (${ID}, ${env}::jsonb, ${sha(t)}, ${body.savedAt})`;
    } else {
      if (!same(sha(t), row.auth_hash))
        return Response.json({ error: "wrong-password" }, { status: 401 });
      await db()`update studio_vault set envelope = ${env}::jsonb, saved_at = ${body.savedAt}, updated_at = now()
                 where id = ${ID}`;
    }
    return Response.json({ ok: true }, noStore);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 },
    );
  }
}
