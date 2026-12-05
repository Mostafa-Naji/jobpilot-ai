import * as adminCvs from "@/server/admin-cvs";
import * as applicationQueue from "@/server/application-queue";
import * as applications from "@/server/applications";
import * as cvs from "@/server/cvs";
import * as emailCallback from "@/server/email-callback";
import * as emailConnect from "@/server/email-connect";
import * as emailMessages from "@/server/email-messages";
import * as emailSettings from "@/server/email-settings";
import * as jobs from "@/server/jobs";
import * as session from "@/server/session";
import * as suggestions from "@/server/suggestions";
import { workspaceIdFor } from "@/lib/server-auth";

type Handler = (request: Request) => Promise<Response>;
const routes: Record<string, Record<string, Handler>> = {
  "admin/cvs": adminCvs,
  "application-queue": applicationQueue,
  "applications": applications,
  "cvs": cvs,
  "email/connect": emailConnect,
  "email/messages": emailMessages,
  "email/settings": emailSettings,
  "jobs": jobs,
  "session": session,
  "suggestions": suggestions,
};

async function dispatch(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const key = path.join("/");
  const host = request.headers.get("host") ?? "";
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) {
    return Response.json({ error: "Local access only" }, { status: 403 });
  }
  if (request.method !== "GET" && request.headers.get("origin") !== "http://" + host) {
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  }
  try { workspaceIdFor(request); } catch {
    return Response.json({ error: "Open the dashboard first" }, { status: 401 });
  }
  if (request.method !== "GET") {
    const size = Number(request.headers.get("content-length"));
    if (!request.headers.has("content-length") || size > (key === "cvs" ? 8454144 : 65536)) {
      return Response.json({ error: "Missing length or oversized request" }, { status: 413 });
    }
  }
  if (request.method === "GET" && /^email\/callback\/(gmail|outlook)$/.test(key)) {
    return emailCallback.GET(request, { params: Promise.resolve({ provider: path[2] }) });
  }
  const handler = Object.hasOwn(routes, key) ? routes[key][request.method] : undefined;
  if (!handler) return Response.json({ error: "Unknown route" }, { status: 404 });
  const response = await handler(request);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export { dispatch as GET, dispatch as POST, dispatch as PATCH };
