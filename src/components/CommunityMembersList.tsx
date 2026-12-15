"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CommunityRole, SkillLevel } from "@/db/schema";
import { SkillBadge } from "./SkillBadge";
import { ShieldCheck, ShieldOff } from "lucide-react";

export interface CommunityMemberDTO {
  id: string;
  userId: string;
  displayName: string;
  skillLevel: SkillLevel | null;
  role: CommunityRole;
}

export function CommunityMembersList({
  communityId,
  members,
  isAdmin,
  currentUserId,
}: {
  communityId: string;
  members: CommunityMemberDTO[];
  isAdmin: boolean;
  currentUserId: string | null;
}) {
  const router = useRouter();
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const adminCount = members.filter((m) => m.role === "admin").length;

  async function handleRoleChange(targetUserId: string, nextRole: CommunityRole) {
    setBusyUserId(targetUserId);
    setError(null);

    const res = await fetch(
      `/api/communities/${communityId}/members/${targetUserId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      }
    );

    const data = await res.json().catch(() => ({}));
    setBusyUserId(null);

    if (!res.ok) {
      setError(data.error ?? "Gagal mengubah role anggota.");
      return;
    }

    router.refresh();
  }

  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900">
        Anggota Komunitas ({members.length})
      </h2>
      {error && (
        <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      )}
      <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
        {members.map((m) => {
          const isOnlyAdmin = m.role === "admin" && adminCount <= 1;
          const isBusy = busyUserId === m.userId;

          return (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {m.displayName}
                  </p>
                  {currentUserId === m.userId && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                      Anda
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  {m.role === "admin" ? "Admin / Organizer" : "Member"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <SkillBadge level={m.skillLevel} />

                {isAdmin && (
                  <button
                    type="button"
                    disabled={isBusy || isOnlyAdmin}
                    onClick={() =>
                      handleRoleChange(
                        m.userId,
                        m.role === "admin" ? "member" : "admin"
                      )
                    }
                    title={
                      isOnlyAdmin
                        ? "Minimal harus ada 1 admin di komunitas"
                        : m.role === "admin"
                          ? "Turunkan ke Member"
                          : "Jadikan Admin Komunitas"
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      m.role === "admin"
                        ? "border-slate-200 bg-slate-50 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {m.role === "admin" ? (
                      <>
                        <ShieldOff className="h-3 w-3" />
                        <span>Turunkan</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3 w-3" />
                        <span>Admin</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
