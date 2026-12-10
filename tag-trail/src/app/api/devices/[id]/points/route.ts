import { randomUUID } from "node:crypto";
import { noStore, requireViewer, ownerKey } from "../../../../../lib/auth";
import { sql } from "../../../../../lib/db";
import { parseCoordinates } from "../../../../../lib/geo";

export const dynamic = "force-dynamic";

const MAX_BATCH = 200;

async function ownedDevice(id: string, ownerSub: string, stage: string) {
  const rows = await sql<{ id: string }>(
    `select id from devices where id = $1 and owner_sub = $2 and stage = $3`,
    [id, ownerSub, stage],
  );
  return rows[0] ?? null;
}

function normalizePoint(raw: {
  lat?: number;
  lng?: number;
  coordinates?: string;
  recorded_at?: string;
  note?: string;
  source?: string;
}): { lat: number; lng: number; recorded_at: string; note: string; source: string } | null {
  let lat = raw.lat;
  let lng = raw.lng;
  if ((lat === undefined || lng === undefined) && raw.coordinates) {
    const parsed = parseCoordinates(raw.coordinates);
    if (!parsed) return null;
    lat = parsed.lat;
    lng = parsed.lng;
  }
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

  const source =
    raw.source === "map" ||
    raw.source === "paste" ||
    raw.source === "import" ||
    raw.source === "sample" ||
    raw.source === "auto"
      ? raw.source
      : "manual";

  return {
    lat,
    lng,
    recorded_at: recordedAt.toISOString(),
    note: (raw.note ?? "").trim().slice(0, 200),
    source,
  };
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);
  const { id } = await context.params;

  const device = await ownedDevice(id, ownerSub, stage);
  if (!device) {
    return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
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
  for (const raw of rawPoints) {
    const point = normalizePoint(raw as Parameters<typeof normalizePoint>[0]);
    if (!point) {
      return Response.json({ error: "invalid_point" }, { status: 400, headers: noStore });
    }
    const pointId = randomUUID();
    await sql(
      `insert into points (id, device_id, owner_sub, stage, lat, lng, recorded_at, note, source)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        pointId,
        id,
        ownerSub,
        stage,
        point.lat,
        point.lng,
        point.recorded_at,
        point.note,
        point.source,
      ],
    );
    created.push(pointId);
  }

  return Response.json({ ids: created }, { status: 201, headers: noStore });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);
  const { id } = await context.params;

  const device = await ownedDevice(id, ownerSub, stage);
  if (!device) {
    return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  }

  const url = new URL(request.url);
  const pointId = url.searchParams.get("pointId");
  if (!pointId) {
    return Response.json({ error: "missing_point" }, { status: 400, headers: noStore });
  }

  const deleted = await sql<{ id: string }>(
    `delete from points
     where id = $1 and device_id = $2 and owner_sub = $3 and stage = $4
     returning id`,
    [pointId, id, ownerSub, stage],
  );
  if (!deleted[0]) {
    return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  }
  return new Response(null, { status: 204, headers: noStore });
}
