import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { matches } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateMatchesForFreeCourts } from "@/lib/session-service";

const completeSchema = z.object({
  autoFillNext: z.boolean().optional().default(false),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await context.params;

  const match = await db.query.matches.findFirst({
    where: eq(matches.id, matchId),
  });
  if (!match) {
    return NextResponse.json(
      { error: "Pertandingan tidak ditemukan." },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const [updated] = await db
    .update(matches)
    .set({
      status: "completed",
      completedAt: new Date(),
    })
    .where(eq(matches.id, matchId))
    .returning();

  if (parsed.data.autoFillNext) {
    try {
      const next = await generateMatchesForFreeCourts(match.sessionId);
      const filled = next.createdMatches.length > 0;
      return NextResponse.json({
        match: updated,
        matchmaking: next,
        message: filled
          ? `Lapangan ${match.courtNumber} selesai & langsung diisi pertandingan baru!`
          : `Lapangan ${match.courtNumber} selesai. ${next.message}`,
      });
    } catch {
      return NextResponse.json({
        match: updated,
        message: `Lapangan ${match.courtNumber} ditandai selesai.`,
      });
    }
  }

  return NextResponse.json({
    match: updated,
    message: `Lapangan ${match.courtNumber} ditandai selesai.`,
  });
}
