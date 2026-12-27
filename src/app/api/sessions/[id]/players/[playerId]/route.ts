import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { matches, sessionPlayers } from "@/db/schema";
import { getCurrentAdmin, getOwnedSession } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";

const updatePlayerSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  playerClass: z.enum(["A", "B", "C", "D", "E", "F"]).optional(),
  checked: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; playerId: string }> }
) {
  const { id: sessionId, playerId } = await context.params;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await getOwnedSession(sessionId, admin.id);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updatePlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data pemain tidak valid." }, { status: 400 });
  }

  const [updated] = await db
    .update(sessionPlayers)
    .set({
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.playerClass !== undefined
        ? { playerClass: parsed.data.playerClass }
        : {}),
      ...(parsed.data.checked !== undefined
        ? { checked: parsed.data.checked }
        : {}),
    })
    .where(
      and(
        eq(sessionPlayers.id, playerId),
        eq(sessionPlayers.sessionId, sessionId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Pemain tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ player: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; playerId: string }> }
) {
  const { id: sessionId, playerId } = await context.params;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await getOwnedSession(sessionId, admin.id);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  // Prevent deleting a player who is currently in an ongoing match
  const ongoingMatches = await db.query.matches.findMany({
    where: and(eq(matches.sessionId, sessionId), eq(matches.status, "ongoing")),
    with: { players: true },
  });

  const isPlaying = ongoingMatches.some((m) =>
    m.players.some((mp) => mp.playerId === playerId)
  );
  if (isPlaying) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus pemain yang sedang bertanding di lapangan." },
      { status: 409 }
    );
  }

  await db
    .delete(sessionPlayers)
    .where(
      and(
        eq(sessionPlayers.id, playerId),
        eq(sessionPlayers.sessionId, sessionId)
      )
    );

  return NextResponse.json({ ok: true });
}
