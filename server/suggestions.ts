import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { suggestionDecisions } from "@/db/schema";

import { workspaceIdFor as userId } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const rows = await getDb()
      .select()
      .from(suggestionDecisions)
      .where(eq(suggestionDecisions.userId, userId(request)));
    return Response.json({ decisions: Object.fromEntries(rows.map((row) => [row.suggestionId, row.decision])) });
  } catch {
    return Response.json(
      { error: "Unable to load decisions" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as { suggestionId?: unknown; decision?: unknown };
    const suggestionId = typeof payload.suggestionId === "string" ? payload.suggestionId.trim().slice(0, 100) : "";
    const decision = payload.decision === "accepted" || payload.decision === "rejected" ? payload.decision : null;
    if (!suggestionId || !decision) {
      return Response.json({ error: "Invalid decision" }, { status: 400 });
    }

    const owner = userId(request);
    const [saved] = await getDb()
      .insert(suggestionDecisions)
      .values({ id: crypto.randomUUID(), userId: owner, suggestionId, decision })
      .onConflictDoUpdate({
        target: [suggestionDecisions.userId, suggestionDecisions.suggestionId],
        set: { decision, decidedAt: new Date().toISOString() },
      })
      .returning();
    return Response.json({ decision: saved });
  } catch {
    return Response.json(
      { error: "Unable to save decision" },
      { status: 500 },
    );
  }
}
