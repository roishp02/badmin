import { NextResponse } from "next/server";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateMatchesForFreeCourts } from "@/lib/session-service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, sessionId),
  });
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  if (!session.courtCount || session.courtCount < 1) {
    return NextResponse.json(
      { error: "Jumlah lapangan wajib minimal 1 sebelum membuat jadwal." },
      { status: 400 }
    );
  }

  try {
    const result = await generateMatchesForFreeCourts(sessionId);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat jadwal";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
