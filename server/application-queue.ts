import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { applicationApprovalBatches, applicationQueueItems, cvDocuments, jobListings } from "@/db/schema";
import { buildApplicationPacket } from "@/lib/application-packet";
import { jobMatchScore } from "@/lib/job-sources";
import { workspaceIdFor } from "@/lib/server-auth";

const CONSENT = "راجعت مسودات هذه الدفعة وأوافق على فتح روابط التقديم الرسمية. لن يعتبر JobPilot أي طلب مُرسلاً حتى أؤكد الإرسال بنفسي.";

function serialize(row: typeof applicationQueueItems.$inferSelect) {
  return { ...row, screeningAnswers: JSON.parse(row.screeningAnswersJson) as { question: string; answer: string }[] };
}

async function list(owner: string) {
  const rows = await getDb().select().from(applicationQueueItems).where(eq(applicationQueueItems.userId, owner)).orderBy(desc(applicationQueueItems.preparedAt)).limit(20);
  return rows.map(serialize);
}

export async function GET(request: Request) {
  try { return Response.json({ items: await list(workspaceIdFor(request)), consentText: CONSENT }); }
  catch { return Response.json({ error: "Unable to load queue" }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const payload = await request.json().catch(() => ({})) as Record<string, unknown>;
    const action = typeof payload.action === "string" ? payload.action : "prepare";
    const db = getDb();

    if (action === "prepare") {
      const cv = (await db.select().from(cvDocuments).where(eq(cvDocuments.userId, owner)).orderBy(desc(cvDocuments.isActive), desc(cvDocuments.createdAt)).limit(1))[0];
      if (!cv) return Response.json({ error: "ارفع CV أولاً حتى نبني المسودات من خبرتك الفعلية." }, { status: 400 });
      const skills = JSON.parse(cv.skillsJson) as string[];
      const jobs = await db.select().from(jobListings).orderBy(desc(jobListings.publishedAt), desc(jobListings.fetchedAt)).limit(80);
      const ranked = jobs.map((job) => ({ job, score: jobMatchScore({ title: job.title, description: job.description, tags: JSON.parse(job.tagsJson) as string[] }, skills) })).sort((a, b) => b.score - a.score).slice(0, 5);
      for (const { job, score } of ranked) {
        const packet = buildApplicationPacket({ jobTitle: job.title, company: job.company, skills, experienceSummary: cv.experienceSummary });
        await db.insert(applicationQueueItems).values({ id: crypto.randomUUID(), userId: owner, jobId: `${job.source.toLowerCase()}-${job.externalId}`, jobTitle: job.title, company: job.company, jobUrl: job.url, source: job.source, matchScore: score, coverLetter: packet.coverLetter, screeningAnswersJson: JSON.stringify(packet.screeningAnswers) }).onConflictDoUpdate({ target: [applicationQueueItems.userId, applicationQueueItems.jobId], set: { matchScore: score, coverLetter: packet.coverLetter, screeningAnswersJson: JSON.stringify(packet.screeningAnswers), preparedAt: new Date().toISOString() } });
      }
      return Response.json({ items: await list(owner) });
    }

    if (action === "import_linkedin") {
      const url = typeof payload.url === "string" ? payload.url.trim() : "";
      let parsed: URL;
      try { parsed = new URL(url); } catch { return Response.json({ error: "أدخل رابط LinkedIn صالحاً." }, { status: 400 }); }
      if (parsed.protocol !== "https:" || parsed.username || parsed.password || !/(^|\.)linkedin\.com$/i.test(parsed.hostname) || !parsed.pathname.includes("/jobs/")) return Response.json({ error: "نقبل روابط وظائف LinkedIn الرسمية فقط، ولا نقوم بالكشط أو التقديم الآلي." }, { status: 400 });
      const title = typeof payload.title === "string" && payload.title.trim() ? payload.title.trim().slice(0, 140) : "وظيفة من LinkedIn";
      const company = typeof payload.company === "string" && payload.company.trim() ? payload.company.trim().slice(0, 140) : "شركة على LinkedIn";
      const cv = (await db.select().from(cvDocuments).where(eq(cvDocuments.userId, owner)).orderBy(desc(cvDocuments.isActive), desc(cvDocuments.createdAt)).limit(1))[0];
      const skills = cv ? JSON.parse(cv.skillsJson) as string[] : [];
      const packet = buildApplicationPacket({ jobTitle: title, company, skills, experienceSummary: cv?.experienceSummary ?? "" });
      await db.insert(applicationQueueItems).values({ id: crypto.randomUUID(), userId: owner, jobId: `linkedin-${crypto.randomUUID()}`, jobTitle: title, company, jobUrl: parsed.toString(), source: "LinkedIn (manual)", matchScore: 0, coverLetter: packet.coverLetter, screeningAnswersJson: JSON.stringify(packet.screeningAnswers) });
      return Response.json({ items: await list(owner) }, { status: 201 });
    }

    const ids = Array.isArray(payload.ids) ? payload.ids.filter((id): id is string => typeof id === "string").slice(0, 10) : [];
    if (!ids.length) return Response.json({ error: "لم يتم اختيار أي طلب." }, { status: 400 });
    const owned = await db.select().from(applicationQueueItems).where(and(eq(applicationQueueItems.userId, owner), inArray(applicationQueueItems.id, ids)));
    if (owned.length !== ids.length) return Response.json({ error: "تعذّر التحقق من عناصر الدفعة." }, { status: 403 });

    if (action === "approve") {
      if (payload.consent !== true) return Response.json({ error: "الموافقة الصريحة مطلوبة." }, { status: 400 });
      const batchId = crypto.randomUUID();
      const snapshotHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(owned.map((item) => [item.id, item.coverLetter, item.screeningAnswersJson]))));
      const hash = Array.from(new Uint8Array(snapshotHash), (byte) => byte.toString(16).padStart(2, "0")).join("");
      await db.insert(applicationApprovalBatches).values({ id: batchId, userId: owner, consentText: CONSENT, snapshotHash: hash, itemCount: owned.length });
      await db.update(applicationQueueItems).set({ status: "approved", batchId, approvedAt: new Date().toISOString() }).where(and(eq(applicationQueueItems.userId, owner), inArray(applicationQueueItems.id, ids)));
    } else if (action === "opened") {
      await db.update(applicationQueueItems).set({ status: "opened" }).where(and(eq(applicationQueueItems.userId, owner), inArray(applicationQueueItems.id, ids), inArray(applicationQueueItems.status, ["approved", "opened"])));
    } else if (action === "submitted") {
      await db.update(applicationQueueItems).set({ status: "submitted", submittedAt: new Date().toISOString() }).where(and(eq(applicationQueueItems.userId, owner), inArray(applicationQueueItems.id, ids), inArray(applicationQueueItems.status, ["approved", "opened"])));
    } else if (action === "skipped") {
      await db.update(applicationQueueItems).set({ status: "skipped" }).where(and(eq(applicationQueueItems.userId, owner), inArray(applicationQueueItems.id, ids)));
    } else return Response.json({ error: "Unknown action" }, { status: 400 });
    return Response.json({ items: await list(owner) });
  } catch { return Response.json({ error: "Unable to update queue" }, { status: 500 }); }
}
