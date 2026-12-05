import { createHash } from "node:crypto";

// Derive a separate storage key for each browser. Never trust identity headers.
export function workspaceIdFor(request: Request) {
  const token = request.headers.get("cookie")?.match(/(?:^|;\s*)jp_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token) throw new Error("No workspace session");
  return createHash("sha256").update(token).digest("hex");
}

export function isAdminWorkspace(id: string) {
  return Boolean(id && id === process.env.ADMIN_WORKSPACE_ID);
}
