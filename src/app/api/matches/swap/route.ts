import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  matches,
  matchPlayers,
  sessionPlayers,
  type PlayerClass,
} from "@/db/schema";
import { getCurrentAdmin, getOwnedSession } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";
import { computeMatchScoreDiff } from "@/lib/session-service";

const swapSchema = z.object({
  sessionId: z.string().uuid(),
  firstPlayerId: z.string().uuid(),
  secondPlayerId: z.string().uuid(),
});

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = swapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data penukaran pemain tidak valid." },
      { status: 400 }
    );
  }

  const { sessionId, firstPlayerId, secondPlayerId } = parsed.data;
  if (firstPlayerId === secondPlayerId) {
    return NextResponse.json(
      { error: "Pilih dua pemain yang berbeda untuk ditukar." },
      { status: 400 }
    );
  }

  const session = await getOwnedSession(sessionId, admin.id);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  try {
    await db.transaction(async (tx) => {
      const checkedPlayers = await tx.query.sessionPlayers.findMany({
        where: and(
          eq(sessionPlayers.sessionId, sessionId),
          eq(sessionPlayers.checked, true)
        ),
      });
      const checkedSet = new Set(checkedPlayers.map((p) => p.id));
      if (!checkedSet.has(firstPlayerId) || !checkedSet.has(secondPlayerId)) {
        throw new Error("BOTH_PLAYERS_MUST_BE_CHECKED_IN");
      }

      const ongoingMatches = await tx.query.matches.findMany({
        where: and(
          eq(matches.sessionId, sessionId),
          eq(matches.status, "ongoing")
        ),
        with: {
          players: {
            with: { player: true },
          },
        },
      });

      const firstEntry = ongoingMatches
        .flatMap((m) => m.players)
        .find((p) => p.playerId === firstPlayerId);
      const secondEntry = ongoingMatches
        .flatMap((m) => m.players)
        .find((p) => p.playerId === secondPlayerId);

      if (!firstEntry && !secondEntry) {
        throw new Error("AT_LEAST_ONE_MUST_BE_IN_ONGOING_MATCH");
      }

      const affectedMatchIds = new Set<string>();

      if (firstEntry && secondEntry) {
        affectedMatchIds.add(firstEntry.matchId);
        affectedMatchIds.add(secondEntry.matchId);

        await tx
          .delete(matchPlayers)
          .where(eq(matchPlayers.id, firstEntry.id));
        await tx
          .delete(matchPlayers)
          .where(eq(matchPlayers.id, secondEntry.id));

        await tx.insert(matchPlayers).values([
          {
            matchId: firstEntry.matchId,
            playerId: secondPlayerId,
            team: firstEntry.team,
            slot: firstEntry.slot,
          },
          {
            matchId: secondEntry.matchId,
            playerId: firstPlayerId,
            team: secondEntry.team,
            slot: secondEntry.slot,
          },
        ]);
      } else {
        const activeEntry = (firstEntry ?? secondEntry)!;
        const waitingPlayerId = firstEntry ? secondPlayerId : firstPlayerId;
        affectedMatchIds.add(activeEntry.matchId);

        await tx
          .update(matchPlayers)
          .set({ playerId: waitingPlayerId })
          .where(eq(matchPlayers.id, activeEntry.id));
      }

      for (const mId of affectedMatchIds) {
        const updatedPlayers = await tx.query.matchPlayers.findMany({
          where: eq(matchPlayers.matchId, mId),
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
          .where(eq(matches.id, mId));
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menukar pemain";
    if (msg === "BOTH_PLAYERS_MUST_BE_CHECKED_IN") {
      return NextResponse.json(
        { error: "Kedua pemain harus berstatus hadir (checked) di sesi ini." },
        { status: 400 }
      );
    }
    if (msg === "AT_LEAST_ONE_MUST_BE_IN_ONGOING_MATCH") {
      return NextResponse.json(
        { error: "Minimal satu pemain harus berada di pertandingan yang sedang berjalan." },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
