import { noStore, requireViewer, ownerKey } from "../../../../lib/auth";
import { sql } from "../../../../lib/db";

export const dynamic = "force-dynamic";

type DeviceRow = {
  id: string;
  name: string;
  note: string;
  color: string;
  created_at: string | Date;
};

type PointRow = {
  id: string;
  device_id: string;
  lat: number;
  lng: number;
  recorded_at: string | Date;
  note: string;
  source: string;
};

async function ownedDevice(id: string, ownerSub: string, stage: string) {
  const rows = await sql<DeviceRow>(
    `select id, name, note, color, created_at
     from devices
     where id = $1 and owner_sub = $2 and stage = $3`,
    [id, ownerSub, stage],
  );
  return rows[0] ?? null;
}

export async function GET(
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

  const points = await sql<PointRow>(
    `select id, device_id, lat, lng, recorded_at, note, source
     from points
     where device_id = $1 and owner_sub = $2 and stage = $3
     order by recorded_at asc`,
    [id, ownerSub, stage],
  );

  return Response.json(
    {
      device: {
        id: device.id,
        name: device.name,
        note: device.note,
        color: device.color,
        created_at:
          device.created_at instanceof Date
            ? device.created_at.toISOString()
            : String(device.created_at),
        point_count: points.length,
        last_seen_at: points.length
          ? points[points.length - 1].recorded_at instanceof Date
            ? (points[points.length - 1].recorded_at as Date).toISOString()
            : String(points[points.length - 1].recorded_at)
          : null,
        last_lat: points.length ? points[points.length - 1].lat : null,
        last_lng: points.length ? points[points.length - 1].lng : null,
        points: points.map((p) => ({
          id: p.id,
          device_id: p.device_id,
          lat: p.lat,
          lng: p.lng,
          recorded_at:
            p.recorded_at instanceof Date
              ? p.recorded_at.toISOString()
              : String(p.recorded_at),
          note: p.note,
          source: p.source,
        })),
      },
    },
    { headers: noStore },
  );
}

export async function PATCH(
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

  let body: { name?: string; note?: string; color?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: noStore });
  }

  const name = body.name !== undefined ? body.name.trim() : device.name;
  if (!name || name.length > 80) {
    return Response.json({ error: "invalid_name" }, { status: 400, headers: noStore });
  }
  const note =
    body.note !== undefined ? body.note.trim().slice(0, 200) : device.note;
  const color =
    body.color && /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : device.color;

  await sql(
    `update devices set name = $1, note = $2, color = $3
     where id = $4 and owner_sub = $5 and stage = $6`,
    [name, note, color, id, ownerSub, stage],
  );

  return Response.json({ ok: true }, { headers: noStore });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);
  const { id } = await context.params;

  const deleted = await sql<{ id: string }>(
    `delete from devices
     where id = $1 and owner_sub = $2 and stage = $3
     returning id`,
    [id, ownerSub, stage],
  );
  if (!deleted[0]) {
    return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  }
  return new Response(null, { status: 204, headers: noStore });
}
