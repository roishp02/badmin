import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { getCurrentAdmin } from "@/lib/auth-helpers";
import { desc, eq } from "drizzle-orm";

const createSessionSchema = z.object({
  title: z.string().trim().min(2, "Judul sesi minimal 2 karakter").max(100),
  location: z.string().trim().max(120).optional(),
  courtCount: z.coerce.number().int().min(1, "Minimal 1 lapangan").max(20).default(2),
});

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sessions = await db.query.mabarSessions.findMany({
    where: eq(mabarSessions.adminId, admin.id),
    orderBy: [desc(mabarSessions.createdAt)],
    with: {
      players: true,
      matches: true,
    },
  });

  return NextResponse.json({ sessions });
}

export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data sesi tidak valid." },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(mabarSessions)
    .values({
      adminId: admin.id,
      title: parsed.data.title,
      location: parsed.data.location || null,
      courtCount: parsed.data.courtCount,
      status: "open",
    })
    .returning();

  return NextResponse.json({ session: created }, { status: 201 });
}
