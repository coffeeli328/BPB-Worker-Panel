import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db";

export const INGEST_RATE_LIMIT = 120;
export const INGEST_DEDUP_METERS = 35;
export const INGEST_DEDUP_MINUTES = 8;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function mintToken(): { token: string; prefix: string; hash: string } {
  const token = `ft_${randomBytes(24).toString("base64url")}`;
  return { token, prefix: token.slice(0, 10), hash: hashToken(token) };
}

export type IngestAuth = {
  tokenId: string;
  ownerSub: string;
  stage: string;
};

export async function resolveIngestToken(
  authorization: string | null,
): Promise<IngestAuth | null> {
  if (!authorization) return null;
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token.startsWith("ft_")) return null;

  const rows = await sql<{
    id: string;
    owner_sub: string;
    stage: string;
  }>(
    `select id, owner_sub, stage
     from ingest_tokens
     where token_hash = $1 and revoked_at is null
     limit 1`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;

  await sql(`update ingest_tokens set last_used_at = now() where id = $1`, [row.id]);
  return { tokenId: row.id, ownerSub: row.owner_sub, stage: row.stage };
}

export async function enforceIngestRate(tokenId: string): Promise<boolean> {
  const rows = await sql<{
    window_started_at: string | Date;
    hit_count: number;
  }>(`select window_started_at, hit_count from ingest_rate where token_id = $1`, [tokenId]);

  const now = Date.now();
  const current = rows[0];
  if (!current) {
    await sql(
      `insert into ingest_rate (token_id, window_started_at, hit_count)
       values ($1, now(), 1)`,
      [tokenId],
    );
    return true;
  }

  const started =
    current.window_started_at instanceof Date
      ? current.window_started_at.getTime()
      : new Date(current.window_started_at).getTime();

  if (now - started > 60 * 60 * 1000) {
    await sql(
      `update ingest_rate
       set window_started_at = now(), hit_count = 1
       where token_id = $1`,
      [tokenId],
    );
    return true;
  }

  if (current.hit_count >= INGEST_RATE_LIMIT) return false;

  await sql(
    `update ingest_rate set hit_count = hit_count + 1 where token_id = $1`,
    [tokenId],
  );
  return true;
}

function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function isDuplicatePoint(input: {
  deviceId: string;
  ownerSub: string;
  stage: string;
  lat: number;
  lng: number;
  recordedAt: Date;
}): Promise<boolean> {
  const rows = await sql<{
    lat: number;
    lng: number;
    recorded_at: string | Date;
  }>(
    `select lat, lng, recorded_at
     from points
     where device_id = $1 and owner_sub = $2 and stage = $3
     order by recorded_at desc
     limit 1`,
    [input.deviceId, input.ownerSub, input.stage],
  );
  const last = rows[0];
  if (!last) return false;

  const lastAt =
    last.recorded_at instanceof Date
      ? last.recorded_at.getTime()
      : new Date(last.recorded_at).getTime();
  const withinTime =
    Math.abs(input.recordedAt.getTime() - lastAt) <= INGEST_DEDUP_MINUTES * 60 * 1000;
  if (!withinTime) return false;

  return (
    haversineMeters(
      { lat: last.lat, lng: last.lng },
      { lat: input.lat, lng: input.lng },
    ) < INGEST_DEDUP_METERS
  );
}
