"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteSessionButton({
  sessionId,
  sessionTitle,
  variant = "card",
  redirectToHome = false,
}: {
  sessionId: string;
  sessionTitle: string;
  variant?: "card" | "header";
  redirectToHome?: boolean;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    const res = await fetch(`/api/sessions/${sessionId}`, {
      method: "DELETE",
    });
    setLoading(false);

    if (res.ok) {
      setConfirming(false);
      if (redirectToHome) {
        router.push("/");
      }
      router.refresh();
    }
  }

  if (confirming) {
    return (
      <div
        className="inline-flex items-center gap-1.5"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          disabled={loading}
          onClick={handleDelete}
          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
        >
          {loading ? "Menghapus..." : "Ya, Hapus"}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => setConfirming(false)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          Batal
        </button>
      </div>
    );
  }

  if (variant === "header") {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        title={`Hapus sesi ${sessionTitle} dari database`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
        <span>Akhiri &amp; Hapus Sesi</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setConfirming(true);
      }}
      title={`Hapus sesi ${sessionTitle}`}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
    >
      <Trash2 className="h-3 w-3" />
      <span>Hapus</span>
    </button>
  );
}
