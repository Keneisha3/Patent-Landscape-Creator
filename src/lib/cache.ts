import { promises as fs } from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";

// ---------------------------------------------------------------------------
// Simple TTL file cache. Patent queries are cached for 24h so we don't hammer
// the (undocumented) Google Patents endpoint and so repeat searches are instant.
// Uses the OS temp dir, which is writable on Vercel (/tmp) and locally.
// ---------------------------------------------------------------------------

const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const DIR = path.join(os.tmpdir(), "patent-landscape-cache");

export interface Cached<T> {
  data: T;
  storedAt: string; // ISO timestamp of original retrieval
}

function keyToFile(key: string): string {
  const hash = crypto.createHash("sha1").update(key).digest("hex");
  return path.join(DIR, `${hash}.json`);
}

export async function cacheGet<T>(key: string): Promise<Cached<T> | null> {
  try {
    const file = keyToFile(key);
    const raw = await fs.readFile(file, "utf8");
    const parsed = JSON.parse(raw) as Cached<T>;
    const age = Date.now() - new Date(parsed.storedAt).getTime();
    if (age > TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(key: string, data: T): Promise<string> {
  const storedAt = new Date().toISOString();
  try {
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(keyToFile(key), JSON.stringify({ data, storedAt }));
  } catch {
    // cache is best-effort; ignore write failures
  }
  return storedAt;
}
