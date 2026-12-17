import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;
export const isPostgresEnabled = Boolean(connectionString);

type NeonClient = ReturnType<typeof neon>;

let client: NeonClient | null = null;

function sql(): NeonClient {
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  if (!client) client = neon(connectionString);
  return client;
}

export async function initPostgresSchema(): Promise<void> {
  if (!isPostgresEnabled) return;
  const db = sql();
  await db`
    CREATE TABLE IF NOT EXISTS paradox_store (
      key text PRIMARY KEY,
      value jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
}

export async function pgLoadAll(): Promise<Array<{ key: string; value: unknown }>> {
  if (!isPostgresEnabled) return [];
  const rows = await sql()`SELECT key, value FROM paradox_store ORDER BY key`;
  return rows as Array<{ key: string; value: unknown }>;
}

export async function pgWriteChanges(
  upserts: Array<{ key: string; value: unknown }>,
  deletes: string[],
): Promise<void> {
  if (!isPostgresEnabled) return;
  const db = sql();
  for (const { key, value } of upserts) {
    await db`
      INSERT INTO paradox_store (key, value, updated_at)
      VALUES (${key}, ${JSON.stringify(value)}::jsonb, now())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = now()
    `;
  }
  for (const key of deletes) {
    await db`DELETE FROM paradox_store WHERE key = ${key}`;
  }
}
