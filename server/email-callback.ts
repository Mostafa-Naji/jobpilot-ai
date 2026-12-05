import { and, eq } from "drizzle-orm";
import { env } from "node:process";
import { getDb } from "@/db";
import { emailConnections, oauthStates } from "@/db/schema";
import { encryptToken, sha256 } from "@/lib/email-crypto";
import { workspaceIdFor } from "@/lib/server-auth";

export async function GET(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  const origin = env.APP_ORIGIN ?? new URL(request.url).origin;
  try {
    const { provider } = await params;
    if (provider !== "gmail" && provider !== "outlook") throw new Error("Unsupported email provider");
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    if (!code || !state) throw new Error("Missing email authorization response");
    const owner = workspaceIdFor(request);
    const stateHash = await sha256(state);
    const db = getDb();
    const [stored] = await db.select().from(oauthStates).where(and(eq(oauthStates.stateHash, stateHash), eq(oauthStates.userId, owner), eq(oauthStates.provider, provider))).limit(1);
    if (!stored || new Date(stored.expiresAt).getTime() < Date.now()) throw new Error("Email authorization expired");

    const redirectUri = `${origin}/api/email/callback/${provider}`;
    const tokenUrl = provider === "gmail" ? "https://oauth2.googleapis.com/token" : "https://login.microsoftonline.com/common/oauth2/v2.0/token";
    const clientId = provider === "gmail" ? env.GMAIL_CLIENT_ID : env.MICROSOFT_CLIENT_ID;
    const clientSecret = provider === "gmail" ? env.GMAIL_CLIENT_SECRET : env.MICROSOFT_CLIENT_SECRET;
    if (!clientId || !clientSecret) throw new Error("Email provider credentials are incomplete");
    const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri, grant_type: "authorization_code" });
    if (provider === "outlook") body.set("scope", "openid email offline_access Mail.Read");
    const tokenResponse = await fetch(tokenUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });
    const token = await tokenResponse.json() as { access_token?: string; refresh_token?: string; expires_in?: number; error_description?: string };
    if (!tokenResponse.ok || !token.access_token) throw new Error(token.error_description ?? "Email token exchange failed");

    const [existing] = await db.select().from(emailConnections).where(eq(emailConnections.userId, owner)).limit(1);
    await db.insert(emailConnections).values({
      id: existing?.id ?? crypto.randomUUID(),
      userId: owner,
      provider,
      emailAddress: existing?.emailAddress ?? "",
      status: "connected",
      accessTokenCipher: await encryptToken(token.access_token),
      refreshTokenCipher: token.refresh_token ? await encryptToken(token.refresh_token) : null,
      tokenExpiresAt: new Date(Date.now() + (token.expires_in ?? 3600) * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    }).onConflictDoUpdate({
      target: emailConnections.userId,
      set: {
        provider,
        status: "connected",
        accessTokenCipher: await encryptToken(token.access_token),
        refreshTokenCipher: token.refresh_token ? await encryptToken(token.refresh_token) : null,
        tokenExpiresAt: new Date(Date.now() + (token.expires_in ?? 3600) * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
    await db.delete(oauthStates).where(eq(oauthStates.stateHash, stateHash));
    return Response.redirect(`${origin}/?view=email&connected=1`, 302);
  } catch {
    const message = encodeURIComponent("Email connection failed");
    return Response.redirect(`${origin}/?view=email&email_error=${message}`, 302);
  }
}
