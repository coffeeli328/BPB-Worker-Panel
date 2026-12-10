import { randomUUID } from "node:crypto";
import { noStore, ownerKey, requireViewer } from "../../../lib/auth";
import { sql } from "../../../lib/db";
import { mintToken } from "../../../lib/ingest";

export const dynamic = "force-dynamic";

type TokenRow = {
  id: string;
  label: string;
  token_prefix: string;
  created_at: string | Date;
  last_used_at: string | Date | null;
  revoked_at: string | Date | null;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);

  const rows = await sql<TokenRow>(
    `select id, label, token_prefix, created_at, last_used_at, revoked_at
     from ingest_tokens
     where owner_sub = $1 and stage = $2
     order by created_at desc`,
    [ownerSub, stage],
  );

  return Response.json(
    {
      tokens: rows.map((row) => ({
        id: row.id,
        label: row.label,
        token_prefix: row.token_prefix,
        created_at: iso(row.created_at),
        last_used_at: iso(row.last_used_at),
        revoked: Boolean(row.revoked_at),
      })),
    },
    { headers: noStore },
  );
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { ownerSub, stage } = ownerKey(viewer);

  let body: { label?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const active = await sql<{ count: string | number }>(
    `select count(*)::int as count from ingest_tokens
     where owner_sub = $1 and stage = $2 and revoked_at is null`,
    [ownerSub, stage],
  );
  if (Number(active[0]?.count ?? 0) >= 5) {
    return Response.json({ error: "too_many_tokens" }, { status: 400, headers: noStore });
  }

  const label = (body.label ?? "Mac 自动上报").trim().slice(0, 60) || "Mac 自动上报";
  const minted = mintToken();
  const id = randomUUID();

  await sql(
    `insert into ingest_tokens (id, owner_sub, stage, label, token_hash, token_prefix)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, ownerSub, stage, label, minted.hash, minted.prefix],
  );

  return Response.json(
    {
      id,
      label,
      token: minted.token,
      token_prefix: minted.prefix,
      warning: "令牌只显示一次，请立刻复制到本机脚本。",
    },
    { status: 201, headers: noStore },
  );
}
