import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { sessionPlayers } from "@/db/schema";
import { getCurrentAdmin, getOwnedSession } from "@/lib/auth-helpers";

const singlePlayerSchema = z.object({
  name: z.string().trim().min(1, "Nama pemain wajib diisi").max(60),
  playerClass: z.enum(["A", "B", "C", "D", "E", "F"]),
  checked: z.boolean().optional().default(true),
});

const bulkSchema = z.object({
  players: z.array(singlePlayerSchema).min(1).max(60),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await getOwnedSession(sessionId, admin.id);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Data pemain tidak valid." }, { status: 400 });
  }

  // Support either { players: [...] } or { name, playerClass }
  if (Array.isArray(body.players)) {
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Format daftar pemain tidak valid." },
        { status: 400 }
      );
    }

    const inserted = await db
      .insert(sessionPlayers)
      .values(
        parsed.data.players.map((p) => ({
          sessionId,
          name: p.name,
          playerClass: p.playerClass,
          checked: p.checked,
        }))
      )
      .returning();

    return NextResponse.json({ players: inserted }, { status: 201 });
  }

  const parsed = singlePlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pemain tidak valid." },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(sessionPlayers)
    .values({
      sessionId,
      name: parsed.data.name,
      playerClass: parsed.data.playerClass,
      checked: parsed.data.checked,
    })
    .returning();

  return NextResponse.json({ player: created }, { status: 201 });
}
