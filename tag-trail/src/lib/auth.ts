import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";

export type Viewer = VerifiedIdentity;

export async function requireViewer(request: Request): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return identity;
}

export function ownerKey(viewer: Viewer): { ownerSub: string; stage: string } {
  return { ownerSub: viewer.sub, stage: viewer.stage };
}

export const noStore = {
  "cache-control": "private, no-store",
} as const;
