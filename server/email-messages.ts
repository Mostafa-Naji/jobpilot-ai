import { desc, eq } from "drizzle-orm";
import { env } from "node:process";
import { getDb } from "@/db";
import { emailConnections, emailMessages } from "@/db/schema";
import { decryptToken, encryptToken } from "@/lib/email-crypto";
import { workspaceIdFor } from "@/lib/server-auth";

type InboxItem = { externalId: string; subject: string; sender: string; snippet: string; receivedAt: string; isRead: boolean };

async function refreshAccessToken(connection: typeof emailConnections.$inferSelect) {
  if (!connection.refreshTokenCipher) throw new Error("Reconnect your inbox to continue syncing");
  const refreshToken = await decryptToken(connection.refreshTokenCipher);
  const isGmail = connection.provider === "gmail";
  const clientId = isGmail ? env.GMAIL_CLIENT_ID : env.MICROSOFT_CLIENT_ID;
  const clientSecret = isGmail ? env.GMAIL_CLIENT_SECRET : env.MICROSOFT_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Email provider credentials are incomplete");
  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" });
  if (!isGmail) body.set("scope", "openid email offline_access Mail.Read");
  const response = await fetch(isGmail ? "https://oauth2.googleapis.com/token" : "https://login.microsoftonline.com/common/oauth2/v2.0/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body,
  });
  const token = await response.json() as { access_token?: string; expires_in?: number; error_description?: string };
  if (!response.ok || !token.access_token) throw new Error(token.error_description ?? "Inbox refresh failed");
  await getDb().update(emailConnections).set({
    accessTokenCipher: await encryptToken(token.access_token),
    tokenExpiresAt: new Date(Date.now() + (token.expires_in ?? 3600) * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  }).where(eq(emailConnections.id, connection.id));
  return token.access_token;
}

async function accessToken(connection: typeof emailConnections.$inferSelect) {
  if (!connection.accessTokenCipher) throw new Error("Inbox is not connected");
  if (connection.tokenExpiresAt && new Date(connection.tokenExpiresAt).getTime() < Date.now() + 60_000) return refreshAccessToken(connection);
  return decryptToken(connection.accessTokenCipher);
}

async function gmailMessages(token: string): Promise<InboxItem[]> {
  const query = encodeURIComponent("newer_than:60d (application OR interview OR position OR hiring OR recruiter OR vacancy)");
  const listResponse = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=25&q=${query}`, { headers: { authorization: `Bearer ${token}` } });
  if (!listResponse.ok) throw new Error("Gmail sync failed");
  const list = await listResponse.json() as { messages?: { id: string }[] };
  const details = await Promise.all((list.messages ?? []).slice(0, 25).map(async ({ id }) => {
    const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`, { headers: { authorization: `Bearer ${token}` } });
    if (!response.ok) return null;
    const message = await response.json() as { id: string; snippet?: string; internalDate?: string; labelIds?: string[]; payload?: { headers?: { name: string; value: string }[] } };
    const headers = Object.fromEntries((message.payload?.headers ?? []).map((item) => [item.name.toLowerCase(), item.value]));
    return {
      externalId: message.id,
      subject: headers.subject || "رد جديد",
      sender: headers.from || "Unknown sender",
      snippet: message.snippet ?? "",
      receivedAt: message.internalDate ? new Date(Number(message.internalDate)).toISOString() : new Date(headers.date || Date.now()).toISOString(),
      isRead: message.labelIds ? !message.labelIds.includes("UNREAD") : true,
    } satisfies InboxItem;
  }));
  return details.filter((item): item is InboxItem => item !== null);
}

async function outlookMessages(token: string): Promise<InboxItem[]> {
  const url = "https://graph.microsoft.com/v1.0/me/messages?$top=25&$select=id,subject,from,receivedDateTime,bodyPreview,isRead&$orderby=receivedDateTime%20desc";
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error("Outlook sync failed");
  const data = await response.json() as { value?: { id: string; subject?: string; bodyPreview?: string; receivedDateTime?: string; isRead?: boolean; from?: { emailAddress?: { name?: string; address?: string } } }[] };
  const keywords = /application|interview|position|hiring|recruiter|vacancy|job|طلب|مقابلة|وظيفة/i;
  return (data.value ?? []).filter((item) => keywords.test(`${item.subject} ${item.bodyPreview}`)).map((item) => ({
    externalId: item.id,
    subject: item.subject || "رد جديد",
    sender: item.from?.emailAddress?.name || item.from?.emailAddress?.address || "Unknown sender",
    snippet: item.bodyPreview ?? "",
    receivedAt: item.receivedDateTime ?? new Date().toISOString(),
    isRead: item.isRead ?? true,
  }));
}

async function savedMessages(owner: string) {
  return getDb().select({
    id: emailMessages.id,
    subject: emailMessages.subject,
    sender: emailMessages.sender,
    snippet: emailMessages.snippet,
    receivedAt: emailMessages.receivedAt,
    isRead: emailMessages.isRead,
  }).from(emailMessages).where(eq(emailMessages.userId, owner)).orderBy(desc(emailMessages.receivedAt)).limit(40);
}

export async function GET(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const [connection] = await getDb().select().from(emailConnections).where(eq(emailConnections.userId, owner)).limit(1);
    return Response.json({ connected: connection?.status === "connected", messages: await savedMessages(owner) });
  } catch {
    return Response.json({ error: "Unable to load replies" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const db = getDb();
    const [connection] = await db.select().from(emailConnections).where(eq(emailConnections.userId, owner)).limit(1);
    if (!connection || connection.status !== "connected") return Response.json({ error: "Connect Gmail or Outlook first" }, { status: 409 });
    const token = await accessToken(connection);
    const messages = connection.provider === "gmail" ? await gmailMessages(token) : await outlookMessages(token);
    for (const message of messages) {
      await db.insert(emailMessages).values({
        id: crypto.randomUUID(), userId: owner, provider: connection.provider, externalId: message.externalId,
        subject: message.subject.slice(0, 300), sender: message.sender.slice(0, 300), snippet: message.snippet.slice(0, 1200), receivedAt: message.receivedAt, isRead: message.isRead,
      }).onConflictDoUpdate({
        target: [emailMessages.userId, emailMessages.externalId],
        set: { subject: message.subject.slice(0, 300), sender: message.sender.slice(0, 300), snippet: message.snippet.slice(0, 1200), receivedAt: message.receivedAt, isRead: message.isRead },
      });
    }
    return Response.json({ synced: messages.length, connected: true, messages: await savedMessages(owner) });
  } catch {
    return Response.json({ error: "Unable to sync replies" }, { status: 502 });
  }
}
