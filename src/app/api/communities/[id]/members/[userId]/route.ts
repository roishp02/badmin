import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { communityMembers } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";

const updateRoleSchema = z.object({
  role: z.enum(["member", "admin"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  const { id: communityId, userId: targetUserId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = await isCommunityAdmin(user.id, communityId, user.globalRole);
  if (!admin) {
    return NextResponse.json(
      { error: "Hanya admin komunitas yang dapat mengubah role anggota." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  }

  const targetMembership = await db.query.communityMembers.findFirst({
    where: and(
      eq(communityMembers.communityId, communityId),
      eq(communityMembers.userId, targetUserId)
    ),
  });

  if (!targetMembership) {
    return NextResponse.json(
      { error: "Anggota tidak ditemukan di komunitas ini." },
      { status: 404 }
    );
  }

  // Prevent removing the last admin in the community
  if (targetMembership.role === "admin" && parsed.data.role === "member") {
    const allAdmins = await db.query.communityMembers.findMany({
      where: and(
        eq(communityMembers.communityId, communityId),
        eq(communityMembers.role, "admin")
      ),
    });
    if (allAdmins.length <= 1) {
      return NextResponse.json(
        {
          error:
            "Tidak dapat menurunkan admin terakhir. Angkat anggota lain menjadi admin terlebih dahulu.",
        },
        { status: 400 }
      );
    }
  }

  const [updated] = await db
    .update(communityMembers)
    .set({ role: parsed.data.role })
    .where(eq(communityMembers.id, targetMembership.id))
    .returning();

  return NextResponse.json({ membership: updated });
}
