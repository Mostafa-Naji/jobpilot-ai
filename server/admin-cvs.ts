import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { cvDocuments } from "@/db/schema";
import { isAdminWorkspace, workspaceIdFor } from "@/lib/server-auth";

export async function GET(request: Request) {
  try {
    const email = workspaceIdFor(request);
    if (!isAdminWorkspace(email)) return Response.json({ error: "Admin access required" }, { status: 403 });
    const db = getDb();
    const rows = await db.select().from(cvDocuments).where(eq(cvDocuments.shareWithAdmin, true)).orderBy(desc(cvDocuments.createdAt));
    const [{ count: totalCount }] = await db.select({ count: sql<number>`count(*)` }).from(cvDocuments);
    return Response.json({
      totalCount,
      privateCount: Math.max(0, Number(totalCount) - rows.length),
      cvs: rows.map((row) => ({
        id: row.id,
        fileName: row.fileName,
        ownerEmail: row.userId,
        sizeBytes: row.sizeBytes,
        mimeType: row.mimeType,
        status: row.status,
        skills: JSON.parse(row.skillsJson) as string[],
        experienceSummary: row.experienceSummary,
        shareWithAdmin: row.shareWithAdmin,
        isActive: row.isActive,
        createdAt: row.createdAt,
      })),
    });
  } catch {
    return Response.json({ error: "Unable to load admin CVs" }, { status: 500 });
  }
}
