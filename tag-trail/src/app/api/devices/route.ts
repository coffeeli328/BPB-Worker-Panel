import { randomUUID } from "node:crypto";
import { noStore, requireViewer, ownerKey } from "../../../lib/auth";
import { sql } from "../../../lib/db";
import { SAMPLE_DEVICE, SAMPLE_POINTS } from "../../../lib/sample";

export const dynamic = "force-dynamic";

type DeviceRow = {
  id: string;
  name: string;
  note: string;
  color: string;
  created_at: string | Date;
};

type PointStats = {
  device_id: string;
  point_count: string | number;
  last_seen_at: string | Date | null;
  last_lat: number | null;
  last_lng: number | null;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);

  const devices = await sql<DeviceRow>(
    `select id, name, note, color, created_at
     from devices
     where owner_sub = $1 and stage = $2
     order by created_at desc`,
    [ownerSub, stage],
  );

  const stats = await sql<PointStats>(
    `select p.device_id,
            count(*)::int as point_count,
            max(p.recorded_at) as last_seen_at,
            (select p2.lat from points p2
             where p2.device_id = p.device_id
             order by p2.recorded_at desc limit 1) as last_lat,
            (select p3.lng from points p3
             where p3.device_id = p.device_id
             order by p3.recorded_at desc limit 1) as last_lng
     from points p
     where p.owner_sub = $1 and p.stage = $2
     group by p.device_id`,
    [ownerSub, stage],
  );

  const byId = new Map(stats.map((row) => [row.device_id, row]));

  const mapped = devices
    .map((device) => {
      const s = byId.get(device.id);
      return {
        id: device.id,
        name: device.name,
        note: device.note,
        color: device.color,
        created_at: iso(device.created_at)!,
        point_count: Number(s?.point_count ?? 0),
        last_seen_at: iso(s?.last_seen_at ?? null),
        last_lat: s?.last_lat ?? null,
        last_lng: s?.last_lng ?? null,
      };
    })
    .sort((a, b) => {
      const aTime = a.last_seen_at ?? a.created_at;
      const bTime = b.last_seen_at ?? b.created_at;
      return bTime.localeCompare(aTime);
    });

  return Response.json({ devices: mapped }, { headers: noStore });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);

  let body: {
    name?: string;
    note?: string;
    color?: string;
    seedSample?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: noStore });
  }

  if (body.seedSample) {
    const existing = await sql<{ id: string }>(
      `select id from devices where owner_sub = $1 and stage = $2 and note = $3 limit 1`,
      [ownerSub, stage, SAMPLE_DEVICE.note],
    );
    if (existing[0]) {
      return Response.json({ id: existing[0].id, seeded: false }, { headers: noStore });
    }
    const id = randomUUID();
    await sql(
      `insert into devices (id, owner_sub, stage, name, note, color)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, ownerSub, stage, SAMPLE_DEVICE.name, SAMPLE_DEVICE.note, SAMPLE_DEVICE.color],
    );
    for (const point of SAMPLE_POINTS) {
      await sql(
        `insert into points (id, device_id, owner_sub, stage, lat, lng, recorded_at, note, source)
         values ($1, $2, $3, $4, $5, $6, $7, $8, 'sample')`,
        [
          randomUUID(),
          id,
          ownerSub,
          stage,
          point.lat,
          point.lng,
          point.recorded_at,
          point.note,
        ],
      );
    }
    return Response.json({ id, seeded: true }, { status: 201, headers: noStore });
  }

  const name = (body.name ?? "").trim();
  if (!name || name.length > 80) {
    return Response.json({ error: "invalid_name" }, { status: 400, headers: noStore });
  }
  const note = (body.note ?? "").trim().slice(0, 200);
  const color = /^#[0-9a-fA-F]{6}$/.test(body.color ?? "") ? body.color! : "#1f6f8b";
  const id = randomUUID();

  await sql(
    `insert into devices (id, owner_sub, stage, name, note, color)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, ownerSub, stage, name, note, color],
  );

  return Response.json({ id }, { status: 201, headers: noStore });
}
