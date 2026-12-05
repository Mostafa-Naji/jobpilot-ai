import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { applications } from "@/db/schema";

import { workspaceIdFor as userId } from "@/lib/server-auth";

function clean(value: unknown, max = 140) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function boundedScore(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 0;
}

export async function GET(request: Request) {
  try {
    const rows = await getDb()
      .select()
      .from(applications)
      .where(eq(applications.userId, userId(request)))
      .orderBy(desc(applications.appliedAt));
    return Response.json({ applications: rows });
  } catch {
    return Response.json(
      { error: "Unable to load applications" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as Record<string, unknown>;
    const owner = userId(request);
    const jobId = clean(payload.jobId, 80);
    const jobTitle = clean(payload.jobTitle);
    const company = clean(payload.company);
    const source = clean(payload.source, 180) || "JobPilot reviewed application";
    const contactEmail = clean(payload.contactEmail, 254);
    const approvedSuggestionIds = Array.isArray(payload.approvedSuggestionIds)
      ? payload.approvedSuggestionIds.filter((item): item is string => typeof item === "string").slice(0, 20)
      : [];

    if (!jobId || !jobTitle || !company) {
      return Response.json({ error: "Missing required application details" }, { status: 400 });
    }

    const db = getDb();
    const existing = await db
      .select()
      .from(applications)
      .where(and(eq(applications.userId, owner), eq(applications.jobId, jobId)))
      .limit(1);
    if (existing[0]) return Response.json({ application: existing[0], duplicate: true });

    const [application] = await db.insert(applications).values({
      id: crypto.randomUUID(),
      userId: owner,
      jobId,
      jobTitle,
      company,
      status: "opened",
      matchScore: boundedScore(payload.matchScore),
      reviewScore: boundedScore(payload.reviewScore),
      source,
      contactEmail,
      approvedSuggestionIds: JSON.stringify(approvedSuggestionIds),
    }).returning();

    return Response.json({ application }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Unable to save application" },
      { status: 500 },
    );
  }
}
