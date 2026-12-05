import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { emailConnections } from "@/db/schema";
import { workspaceIdFor } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const [connection] = await getDb().select({
      emailAddress: emailConnections.emailAddress,
      provider: emailConnections.provider,
      status: emailConnections.status,
    }).from(emailConnections).where(eq(emailConnections.userId, owner)).limit(1);
    return Response.json({ settings: connection ?? { emailAddress: "", provider: "", status: "not_configured" } });
  } catch {
    return Response.json({ error: "Unable to load email settings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const payload = await request.json() as { emailAddress?: unknown; provider?: unknown };
    const emailAddress = typeof payload.emailAddress === "string" ? payload.emailAddress.trim().toLowerCase().slice(0, 254) : "";
    const provider = payload.provider === "gmail" || payload.provider === "outlook" ? payload.provider : null;
    if (!provider || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress)) {
      return Response.json({ error: "Enter a valid email and provider" }, { status: 400 });
    }
    const [saved] = await getDb().insert(emailConnections).values({
      id: crypto.randomUUID(), userId: owner, provider, emailAddress, status: "saved",
    }).onConflictDoUpdate({
      target: emailConnections.userId,
      set: { provider, emailAddress, status: "saved", accessTokenCipher: null, refreshTokenCipher: null, tokenExpiresAt: null, updatedAt: new Date().toISOString() },
    }).returning({ emailAddress: emailConnections.emailAddress, provider: emailConnections.provider, status: emailConnections.status });
    return Response.json({ settings: saved });
  } catch {
    return Response.json({ error: "Unable to save email settings" }, { status: 500 });
  }
}
