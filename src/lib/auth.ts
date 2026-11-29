import { requireIdentity } from "../../cursor/identity";

export type Viewer = {
  sub: string;
  name: string;
  email: string;
  stage: "production" | "preview" | string;
};

export async function requireViewer(
  request: Request,
): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === "key") {
    return Response.json(
      { error: "person_required" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }
  return {
    sub: identity.sub,
    name: identity.name || "Commander",
    email: identity.email || "",
    stage: identity.stage ?? "production",
  };
}

export function ownerKey(viewer: Viewer): string {
  return `${viewer.stage}:${viewer.sub}`;
}

export const noStore = { "cache-control": "private, no-store" };
