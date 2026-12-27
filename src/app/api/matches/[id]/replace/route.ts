import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  matches,
  matchPlayers,
  sessionPlayers,
  type PlayerClass,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { computeMatchScoreDiff } from "@/lib/session-service";

const replaceSchema = z
  .object({
    oldPlayerId: z.string().uuid(),
    /** Existing checked-in player ID to sub in */
    newPlayerId: z.string().uuid().optional(),
    /** Or create a brand-new replacement player on the spot */
    newPlayerName: z.string().trim().min(1).max(60).optional(),
    newPlayerClass: z.enum(["A", "B", "C", "D", "E", "F"]).optional(),
    /** Mark the replaced player as left early (checked = false) so they aren't scheduled again */
    markLeftEarly: z.boolean().optional().default(true),
  })
  .refine(
    (d) => Boolean(d.newPlayerId) || Boolean(d.newPlayerName && d.newPlayerClass),
    {
      message: "Pilih pemain pengganti atau isi nama & kelas pemain baru.",
    }
  );

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = replaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data penggantian tidak valid." },
      { status: 400 }
    );
  }

  const {
    oldPlayerId,
    newPlayerId,
    newPlayerName,
    newPlayerClass,
    markLeftEarly,
  } = parsed.data;

  try {
    const result = await db.transaction(async (tx) => {
      const match = await tx.query.matches.findFirst({
        where: eq(matches.id, matchId),
        with: {
          players: true,
        },
      });
      if (!match) {
        throw new Error("MATCH_NOT_FOUND");
      }
      if (match.status !== "ongoing") {
        throw new Error("MATCH_NOT_ONGOING");
      }

      const oldSlot = match.players.find((p) => p.playerId === oldPlayerId);
      if (!oldSlot) {
        throw new Error("OLD_PLAYER_NOT_IN_MATCH");
      }

      let replacementId = newPlayerId;

      if (!replacementId && newPlayerName && newPlayerClass) {
        // Create replacement player on the spot
        const [created] = await tx
          .insert(sessionPlayers)
          .values({
            sessionId: match.sessionId,
            name: newPlayerName,
            playerClass: newPlayerClass,
            checked: true,
          })
          .returning();
        replacementId = created.id;
      }

      if (!replacementId || replacementId === oldPlayerId) {
        throw new Error("INVALID_REPLACEMENT");
      }

      // Ensure replacement isn't already in an ongoing match in this session
      const ongoingMatches = await tx.query.matches.findMany({
        where: and(
          eq(matches.sessionId, match.sessionId),
          eq(matches.status, "ongoing")
        ),
        with: { players: true },
      });

      const alreadyPlaying = ongoingMatches.some((m) =>
        m.players.some((mp) => mp.playerId === replacementId)
      );
      if (alreadyPlaying) {
        throw new Error("REPLACEMENT_ALREADY_PLAYING");
      }

      // Ensure replacement is marked checked = true
      await tx
        .update(sessionPlayers)
        .set({ checked: true })
        .where(eq(sessionPlayers.id, replacementId));

      // Replace player in match_players slot
      await tx
        .update(matchPlayers)
        .set({ playerId: replacementId })
        .where(eq(matchPlayers.id, oldSlot.id));

      // Optionally mark the departing player as checked = false (pulang duluan)
      if (markLeftEarly) {
        await tx
          .update(sessionPlayers)
          .set({ checked: false })
          .where(eq(sessionPlayers.id, oldPlayerId));
      }

      // Recompute scoreDiff for this match
      const updatedPlayers = await tx.query.matchPlayers.findMany({
        where: eq(matchPlayers.matchId, matchId),
        with: { player: true },
      });
      const newDiff = computeMatchScoreDiff(
        updatedPlayers.map((p) => ({
          team: p.team,
          playerClass: p.player.playerClass as PlayerClass,
        }))
      );
      await tx
        .update(matches)
        .set({ scoreDiff: newDiff })
        .where(eq(matches.id, matchId));

      return { replacementId, scoreDiff: newDiff };
    });

    return NextResponse.json({
      ok: true,
      ...result,
      message: markLeftEarly
        ? "Pemain berhasil diganti & pemain sebelumnya ditandai pulang."
        : "Pemain berhasil diganti!",
    });
  } catch (err) {
    const code = err instanceof Error ? err.message : "ERROR";
    if (code === "MATCH_NOT_FOUND") {
      return NextResponse.json({ error: "Pertandingan tidak ditemukan." }, { status: 404 });
    }
    if (code === "MATCH_NOT_ONGOING") {
      return NextResponse.json(
        { error: "Hanya pertandingan yang sedang berlangsung yang bisa diganti pemainnya." },
        { status: 400 }
      );
    }
    if (code === "REPLACEMENT_ALREADY_PLAYING") {
      return NextResponse.json(
        { error: "Pemain pengganti sedang bertanding di lapangan lain. Gunakan 'Tukar Posisi' jika ingin menukar." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Gagal mengganti pemain." }, { status: 500 });
  }
}
