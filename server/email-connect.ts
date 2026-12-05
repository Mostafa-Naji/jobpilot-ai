import { env } from "node:process";
import { getDb } from "@/db";
import { oauthStates } from "@/db/schema";
import { sha256 } from "@/lib/email-crypto";
import { workspaceIdFor } from "@/lib/server-auth";

function randomState() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as { provider?: unknown };
    const provider = payload.provider === "gmail" || payload.provider === "outlook" ? payload.provider : null;
    if (!provider) return Response.json({ error: "Choose Gmail or Outlook" }, { status: 400 });
    const clientId = provider === "gmail" ? env.GMAIL_CLIENT_ID : env.MICROSOFT_CLIENT_ID;
    if (!clientId || !env.APP_ORIGIN || !env.EMAIL_CRYPTO_KEY || !(provider === "gmail" ? env.GMAIL_CLIENT_SECRET : env.MICROSOFT_CLIENT_SECRET)) {
      return Response.json({
        error: `${provider === "gmail" ? "Gmail" : "Outlook"} OAuth needs the provider Client ID before the first connection.`,
        code: "provider_not_configured",
      }, { status: 409 });
    }

    const state = randomState();
    await getDb().insert(oauthStates).values({
      stateHash: await sha256(state),
      userId: workspaceIdFor(request),
      provider,
      expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    });
    const redirectUri = `${env.APP_ORIGIN}/api/email/callback/${provider}`;
    const url = provider === "gmail"
      ? new URL("https://accounts.google.com/o/oauth2/v2/auth")
      : new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("state", state);
    if (provider === "gmail") {
      url.searchParams.set("scope", "openid email https://www.googleapis.com/auth/gmail.readonly");
      url.searchParams.set("access_type", "offline");
      url.searchParams.set("prompt", "consent");
    } else {
      url.searchParams.set("scope", "openid email offline_access Mail.Read");
      url.searchParams.set("response_mode", "query");
    }
    return Response.json({ url: url.toString() });
  } catch {
    return Response.json({ error: "Unable to start email connection" }, { status: 500 });
  }
}
