import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { getCurrentAdmin, getOwnedSession } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";

const updateSessionSchema = z.object({
  title: z.string().trim().min(2, "Judul minimal 2 karakter").max(100).optional(),
  location: z.string().trim().max(120).optional().nullable(),
  courtCount: z.coerce.number().int().min(1).max(20).optional(),
  status: z.enum(["open", "ongoing", "completed"]).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await getOwnedSession(sessionId, admin.id);
  if (!existing) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(mabarSessions)
    .set({
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.location !== undefined
        ? { location: parsed.data.location || null }
        : {}),
      ...(parsed.data.courtCount !== undefined
        ? { courtCount: parsed.data.courtCount }
        : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      updatedAt: new Date(),
    })
    .where(eq(mabarSessions.id, sessionId))
    .returning();

  return NextResponse.json({ session: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await getOwnedSession(sessionId, admin.id);
  if (!existing) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  await db.delete(mabarSessions).where(eq(mabarSessions.id, sessionId));
  return NextResponse.json({ ok: true });
}
