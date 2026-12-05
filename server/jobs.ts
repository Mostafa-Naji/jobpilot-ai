import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cvDocuments, jobListings } from "@/db/schema";
import { fetchArbeitnowJobs, fetchRemotiveJobs, jobMatchScore, type NormalizedJob } from "@/lib/job-sources";
import { workspaceIdFor } from "@/lib/server-auth";

async function refreshJobs() {
  const settled = await Promise.allSettled([fetchRemotiveJobs(), fetchArbeitnowJobs()]);
  const jobs = settled.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  if (!jobs.length) throw new Error("Job sources are temporarily unavailable");
  const db = getDb();
  for (const job of jobs.slice(0, 120)) {
    await db.insert(jobListings).values({
      id: crypto.randomUUID(),
      externalId: job.externalId,
      source: job.source,
      title: job.title,
      company: job.company,
      location: job.location,
      remote: job.remote,
      url: job.url,
      description: job.description,
      tagsJson: JSON.stringify(job.tags),
      publishedAt: job.publishedAt,
      fetchedAt: new Date().toISOString(),
    }).onConflictDoUpdate({
      target: [jobListings.source, jobListings.externalId],
      set: {
        title: job.title,
        company: job.company,
        location: job.location,
        remote: job.remote,
        url: job.url,
        description: job.description,
        tagsJson: JSON.stringify(job.tags),
        publishedAt: job.publishedAt,
        fetchedAt: new Date().toISOString(),
      },
    });
  }
  return { count: jobs.length, sources: settled.filter((item) => item.status === "fulfilled").length };
}

function relativePosted(value: string | null) {
  if (!value) return "حديثة";
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000));
  if (hours < 1) return "الآن";
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} يوم`;
}

async function responseJobs(request: Request) {
  const db = getDb();
  const rows = await db.select().from(jobListings).orderBy(desc(jobListings.publishedAt), desc(jobListings.fetchedAt)).limit(80);
  const active = await db.select().from(cvDocuments)
    .where(eq(cvDocuments.userId, workspaceIdFor(request)))
    .orderBy(desc(cvDocuments.isActive), desc(cvDocuments.createdAt)).limit(1);
  const cvSkills = active[0] ? JSON.parse(active[0].skillsJson) as string[] : [];
  const normalized = rows.map((row) => ({
    title: row.title,
    description: row.description,
    tags: JSON.parse(row.tagsJson) as string[],
  }));
  const data = rows.map((row, index) => {
    const job = normalized[index] as NormalizedJob;
    const score = jobMatchScore(job, cvSkills);
    const tags = JSON.parse(row.tagsJson) as string[];
    const overlap = cvSkills.filter((skill) => `${row.title} ${row.description} ${tags.join(" ")}`.toLowerCase().includes(skill.toLowerCase().replace(".js", "")));
    return {
      id: `${row.source.toLowerCase()}-${row.externalId}`,
      title: row.title,
      company: row.company,
      logo: row.company.charAt(0).toUpperCase() || "J",
      logoColor: row.source === "Remotive" ? "#1a5b46" : "#4d61c8",
      location: row.location,
      mode: row.remote ? "Remote" : "On-site / Hybrid",
      salary: "حسب إعلان الشركة",
      posted: relativePosted(row.publishedAt),
      match: score,
      quality: Math.min(95, score + 3),
      skills: tags.slice(0, 7),
      description: row.description.slice(0, 900),
      reasons: [
        { title: "مطابقة مع الـCV", detail: overlap.length ? `مهارات مشتركة: ${overlap.slice(0, 5).join("، ")}.` : "المسمى قريب من المجالات المقترحة في ملفك." },
        { title: "مصدر مباشر", detail: `الإعلان مستورد من ${row.source} مع رابط التقديم الأصلي.` },
      ],
      gaps: [overlap.length ? "راجع المتطلبات الكاملة قبل التقديم؛ التطابق لا يعني استيفاء كل شرط." : "لم نجد أدلة كافية على مهارات محددة؛ اقرأ الإعلان بعناية قبل المتابعة."],
      url: row.url,
      source: row.source,
      isNew: row.publishedAt ? Date.now() - new Date(row.publishedAt).getTime() < 72 * 3_600_000 : false,
    };
  }).sort((a, b) => b.match - a.match);
  return { jobs: data, activeCv: active[0]?.fileName ?? null, lastUpdated: rows[0]?.fetchedAt ?? null };
}

export async function GET(request: Request) {
  try {
    const current = await responseJobs(request);
    const stale = !current.lastUpdated || Date.now() - new Date(current.lastUpdated).getTime() > 24 * 3_600_000;
    if (stale && process.env.LIVE_JOBS === "true") {
      try { await refreshJobs(); } catch { /* Keep the last successful snapshot. */ }
      return Response.json(await responseJobs(request));
    }
    return Response.json(current);
  } catch {
    return Response.json({ error: "Unable to load jobs" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const result = await refreshJobs();
    return Response.json({ ...result, ...(await responseJobs(request)) });
  } catch {
    return Response.json({ error: "Unable to refresh jobs" }, { status: 502 });
  }
}
