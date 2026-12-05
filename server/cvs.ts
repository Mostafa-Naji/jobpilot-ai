import { and, desc, eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { getDb } from "@/db";
import { cvDocuments } from "@/db/schema";
import { analyzeCvText } from "@/lib/cv-analysis";
import { workspaceIdFor } from "@/lib/server-auth";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_PAGES = 10;

function serialize(row: typeof cvDocuments.$inferSelect) {
  return {
    id: row.id,
    fileName: row.fileName,
    sizeBytes: row.sizeBytes,
    mimeType: row.mimeType,
    status: row.status,
    skills: JSON.parse(row.skillsJson) as string[],
    experienceSummary: row.experienceSummary,
    shareWithAdmin: row.shareWithAdmin,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export async function GET(request: Request) {
  try {
    const rows = await getDb().select().from(cvDocuments)
      .where(eq(cvDocuments.userId, workspaceIdFor(request)))
      .orderBy(desc(cvDocuments.createdAt));
    return Response.json({ cvs: rows.map(serialize) });
  } catch {
    return Response.json({ error: "Unable to load CVs" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const form = await request.formData();
    const file = form.get("file");
    const shareWithAdmin = form.get("shareWithAdmin") === "true";
    if (!(file instanceof File)) return Response.json({ error: "Choose a CV file" }, { status: 400 });
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) return Response.json({ error: "CV must be smaller than 8 MB" }, { status: 400 });
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isText = file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt");
    if (!isPdf && !isText) return Response.json({ error: "Upload a PDF or TXT file" }, { status: 415 });

    const bytes = await file.arrayBuffer();
    let extracted = "";
    if (isPdf) {
      const pdf = await getDocumentProxy(new Uint8Array(bytes), { maxImageSize: 16_777_216 });
      if (pdf.numPages > MAX_PAGES) return Response.json({ error: `CVs are limited to ${MAX_PAGES} pages` }, { status: 400 });
      const result = await Promise.race([
        extractText(pdf, { mergePages: true }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("CV analysis timed out")), 12_000)),
      ]);
      extracted = result.text;
    } else {
      extracted = new TextDecoder().decode(bytes);
    }
    if (extracted.trim().length < 80) {
      return Response.json({ error: "We could not read enough text. Upload a text-based PDF; scanned-image OCR comes in the next stage." }, { status: 422 });
    }

    const analysis = analyzeCvText(extracted);
    const db = getDb();
    const existing = await db.select({ id: cvDocuments.id }).from(cvDocuments).where(eq(cvDocuments.userId, owner)).limit(1);
    const id = crypto.randomUUID();
    const objectKey = id;
    const [saved] = await db.insert(cvDocuments).values({
      id,
      userId: owner,
      fileName: file.name.slice(0, 180),
      objectKey,
      mimeType: isPdf ? "application/pdf" : "text/plain",
      sizeBytes: file.size,
      rawText: "",
      skillsJson: JSON.stringify(analysis.skills),
      experienceSummary: `${analysis.experienceSummary} الوظائف المقترحة: ${analysis.recommendedTitles.join("، ")}.`,
      status: "analyzed",
      shareWithAdmin,
      isActive: existing.length === 0,
    }).returning();
    return Response.json({ cv: serialize(saved), analysis: { recommendedTitles: analysis.recommendedTitles } }, { status: 201 });
  } catch {
    return Response.json({ error: "Unable to analyze CV" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const owner = workspaceIdFor(request);
    const payload = await request.json() as { id?: unknown; shareWithAdmin?: unknown; makeActive?: unknown };
    const id = typeof payload.id === "string" ? payload.id : "";
    if (!id) return Response.json({ error: "CV id is required" }, { status: 400 });
    const db = getDb();
    const owned = await db.select().from(cvDocuments).where(and(eq(cvDocuments.id, id), eq(cvDocuments.userId, owner))).limit(1);
    if (!owned[0]) return Response.json({ error: "CV not found" }, { status: 404 });

    if (payload.makeActive === true) {
      await db.update(cvDocuments).set({ isActive: false }).where(eq(cvDocuments.userId, owner));
      await db.update(cvDocuments).set({ isActive: true }).where(and(eq(cvDocuments.id, id), eq(cvDocuments.userId, owner)));
    }
    if (typeof payload.shareWithAdmin === "boolean") {
      await db.update(cvDocuments).set({ shareWithAdmin: payload.shareWithAdmin }).where(and(eq(cvDocuments.id, id), eq(cvDocuments.userId, owner)));
    }
    const [updated] = await db.select().from(cvDocuments).where(and(eq(cvDocuments.id, id), eq(cvDocuments.userId, owner))).limit(1);
    return Response.json({ cv: serialize(updated) });
  } catch {
    return Response.json({ error: "Unable to update CV" }, { status: 500 });
  }
}
