import { isAdminWorkspace, workspaceIdFor } from "@/lib/server-auth";

export async function GET(request: Request) {
  const workspaceId = workspaceIdFor(request);
  return Response.json({ workspaceId, isAdmin: isAdminWorkspace(workspaceId) });
}
