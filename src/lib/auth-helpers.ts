import { auth } from "@/auth";
import { db } from "@/db";
import { mabarSessions, users } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  const session = await auth();
  if (!session?.user?.email) return null;

  const dbUser = await db.query.users.findFirst({
    where: eq(users.email, session.user.email.toLowerCase()),
  });

  return dbUser ?? null;
}

export async function getOwnedSession(sessionId: string, adminId: string) {
  return db.query.mabarSessions.findFirst({
    where: and(
      eq(mabarSessions.id, sessionId),
      eq(mabarSessions.adminId, adminId)
    ),
  });
}
