export type NormalizedJob = {
  externalId: string;
  source: "Remotive" | "Arbeitnow";
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  description: string;
  tags: string[];
  publishedAt: string | null;
};

function plainText(value: unknown) {
  return String(value ?? "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 12_000);
}

async function fetchJson(url: string) {
  const response = await fetch(url, { headers: { accept: "application/json", "user-agent": "JobPilotAI/1.0" }, signal: AbortSignal.timeout(9_000) });
  if (!response.ok) throw new Error(`Job source returned ${response.status}`);
  return response.json() as Promise<Record<string, unknown>>;
}

export async function fetchRemotiveJobs(): Promise<NormalizedJob[]> {
  const data = await fetchJson("https://remotive.com/api/remote-jobs?category=software-dev&limit=60");
  const rows = Array.isArray(data.jobs) ? data.jobs as Record<string, unknown>[] : [];
  return rows.map((row) => ({
    externalId: String(row.id ?? row.url),
    source: "Remotive" as const,
    title: plainText(row.title),
    company: plainText(row.company_name),
    location: plainText(row.candidate_required_location) || "Worldwide",
    remote: true,
    url: String(row.url ?? ""),
    description: plainText(row.description),
    tags: Array.isArray(row.tags) ? row.tags.map(plainText).filter(Boolean).slice(0, 12) : [],
    publishedAt: typeof row.publication_date === "string" ? row.publication_date : null,
  })).filter((job) => job.externalId && job.title && job.company && /^https:\/\//i.test(job.url));
}

export async function fetchArbeitnowJobs(): Promise<NormalizedJob[]> {
  const data = await fetchJson("https://www.arbeitnow.com/api/job-board-api");
  const rows = Array.isArray(data.data) ? data.data as Record<string, unknown>[] : [];
  return rows.map((row) => ({
    externalId: String(row.slug ?? row.url),
    source: "Arbeitnow" as const,
    title: plainText(row.title),
    company: plainText(row.company_name),
    location: plainText(row.location) || "Europe / Remote",
    remote: Boolean(row.remote),
    url: String(row.url ?? ""),
    description: plainText(row.description),
    tags: Array.isArray(row.tags) ? row.tags.map(plainText).filter(Boolean).slice(0, 12) : [],
    publishedAt: typeof row.created_at === "string" ? row.created_at : null,
  })).filter((job) => job.externalId && job.title && job.company && /^https:\/\//i.test(job.url));
}

export function jobMatchScore(job: Pick<NormalizedJob, "title" | "description" | "tags">, cvSkills: string[]) {
  if (!cvSkills.length) return 68;
  const haystack = `${job.title} ${job.description} ${job.tags.join(" ")}`.toLowerCase();
  const matches = cvSkills.filter((skill) => haystack.includes(skill.toLowerCase().replace(".js", "")));
  return Math.min(97, Math.round(58 + (matches.length / Math.max(cvSkills.length, 4)) * 39));
}
