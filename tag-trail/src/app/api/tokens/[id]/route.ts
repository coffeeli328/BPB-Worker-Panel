import { noStore, ownerKey, requireViewer } from "../../../../lib/auth";
import { sql } from "../../../../lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);
  const { id } = await context.params;

  const rows = await sql<{ id: string }>(
    `update ingest_tokens
     set revoked_at = now()
     where id = $1 and owner_sub = $2 and stage = $3 and revoked_at is null
     returning id`,
    [id, ownerSub, stage],
  );
  if (!rows[0]) {
    return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  }
  return new Response(null, { status: 204, headers: noStore });
}
