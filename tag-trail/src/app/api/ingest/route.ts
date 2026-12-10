import { randomUUID } from "node:crypto";
import { noStore } from "../../../lib/auth";
import { sql } from "../../../lib/db";
import {
  enforceIngestRate,
  isDuplicatePoint,
  resolveIngestToken,
} from "../../../lib/ingest";

export const dynamic = "force-dynamic";

const MAX_BATCH = 50;
const COLORS = ["#1f6f8b", "#c45c26", "#2a9d8f", "#6b4f3a", "#3d5a80"];

type IngestPoint = {
  lat?: number;
  lng?: number;
  recorded_at?: string;
  note?: string;
  device_id?: string;
  device_name?: string;
};

function normalizePoint(raw: IngestPoint): {
  lat: number;
  lng: number;
  recorded_at: Date;
  note: string;
  device_id?: string;
  device_name?: string;
} | null {
  const lat = raw.lat;
  const lng = raw.lng;
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null;
  }
  const recordedAt = raw.recorded_at ? new Date(raw.recorded_at) : new Date();
  if (Number.isNaN(recordedAt.getTime())) return null;
  return {
    lat,
    lng,
    recorded_at: recordedAt,
    note: (raw.note ?? "").trim().slice(0, 200),
    device_id: raw.device_id?.trim(),
    device_name: raw.device_name?.trim().slice(0, 80),
  };
}

async function resolveDevice(input: {
  ownerSub: string;
  stage: string;
  deviceId?: string;
  deviceName?: string;
}): Promise<string | null> {
  if (input.deviceId) {
    const rows = await sql<{ id: string }>(
      `select id from devices
       where id = $1 and owner_sub = $2 and stage = $3`,
      [input.deviceId, input.ownerSub, input.stage],
    );
    return rows[0]?.id ?? null;
  }

  const name = input.deviceName;
  if (!name) return null;

  const existing = await sql<{ id: string }>(
    `select id from devices
     where owner_sub = $1 and stage = $2 and name = $3
     order by created_at asc
     limit 1`,
    [input.ownerSub, input.stage, name],
  );
  if (existing[0]) return existing[0].id;

  const id = randomUUID();
  const countRows = await sql<{ count: string | number }>(
    `select count(*)::int as count from devices where owner_sub = $1 and stage = $2`,
    [input.ownerSub, input.stage],
  );
  const color = COLORS[Number(countRows[0]?.count ?? 0) % COLORS.length];
  await sql(
    `insert into devices (id, owner_sub, stage, name, note, color)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, input.ownerSub, input.stage, name, "由自动上报创建", color],
  );
  return id;
}

export async function POST(request: Request) {
  const auth = await resolveIngestToken(request.headers.get("authorization"));
  if (!auth) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  }

  const allowed = await enforceIngestRate(auth.tokenId);
  if (!allowed) {
    return Response.json({ error: "rate_limited" }, { status: 429, headers: noStore });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: noStore });
  }

  const rawPoints = Array.isArray(body.points) ? body.points : [body];
  if (rawPoints.length === 0 || rawPoints.length > MAX_BATCH) {
    return Response.json({ error: "invalid_batch" }, { status: 400, headers: noStore });
  }

  const created: string[] = [];
  const skipped: string[] = [];

  for (const raw of rawPoints) {
    const point = normalizePoint(raw as IngestPoint);
    if (!point) {
      return Response.json({ error: "invalid_point" }, { status: 400, headers: noStore });
    }

    const deviceId = await resolveDevice({
      ownerSub: auth.ownerSub,
      stage: auth.stage,
      deviceId: point.device_id,
      deviceName: point.device_name,
    });
    if (!deviceId) {
      return Response.json({ error: "device_required" }, { status: 400, headers: noStore });
    }

    const duplicate = await isDuplicatePoint({
      deviceId,
      ownerSub: auth.ownerSub,
      stage: auth.stage,
      lat: point.lat,
      lng: point.lng,
      recordedAt: point.recorded_at,
    });
    if (duplicate) {
      skipped.push("duplicate");
      continue;
    }

    const pointId = randomUUID();
    await sql(
      `insert into points (id, device_id, owner_sub, stage, lat, lng, recorded_at, note, source)
       values ($1, $2, $3, $4, $5, $6, $7, $8, 'auto')`,
      [
        pointId,
        deviceId,
        auth.ownerSub,
        auth.stage,
        point.lat,
        point.lng,
        point.recorded_at.toISOString(),
        point.note,
      ],
    );
    created.push(pointId);
  }

  return Response.json(
    { ids: created, skipped: skipped.length, device_resolved: true },
    { status: 201, headers: noStore },
  );
}
