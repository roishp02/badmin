import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";

const updateSessionSchema = z.object({
  title: z.string().trim().min(3, "Judul sesi minimal 3 karakter").max(100),
  sessionDate: z.string().min(1, "Tanggal & waktu sesi wajib diisi"),
  location: z.string().trim().min(3, "Lokasi GOR wajib diisi").max(150),
  maxPlayers: z.coerce.number().int().min(4).max(100),
  notes: z.string().trim().max(500).optional().nullable(),
  status: z.enum(["open", "ongoing", "completed", "cancelled"]).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, sessionId),
  });
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  const admin = await isCommunityAdmin(
    user.id,
    session.communityId,
    user.globalRole
  );
  if (!admin) {
    return NextResponse.json(
      { error: "Hanya admin komunitas yang dapat mengubah sesi mabar." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data sesi tidak valid." },
      { status: 400 }
    );
  }

  const parsedDate = new Date(parsed.data.sessionDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: "Format tanggal tidak valid." }, { status: 400 });
  }

  const [updated] = await db
    .update(mabarSessions)
    .set({
      title: parsed.data.title,
      sessionDate: parsedDate,
      location: parsed.data.location,
      maxPlayers: parsed.data.maxPlayers,
      notes: parsed.data.notes || null,
      status: parsed.data.status ?? session.status,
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
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, sessionId),
  });
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  const admin = await isCommunityAdmin(
    user.id,
    session.communityId,
    user.globalRole
  );
  if (!admin) {
    return NextResponse.json(
      { error: "Hanya admin komunitas yang dapat menghapus sesi mabar." },
      { status: 403 }
    );
  }

  await db.delete(mabarSessions).where(eq(mabarSessions.id, sessionId));

  return NextResponse.json({ ok: true });
}
