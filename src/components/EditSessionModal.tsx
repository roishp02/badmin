"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SessionStatus } from "@/db/schema";
import { Pencil, Trash2, X } from "lucide-react";

export function EditSessionModal({
  sessionId,
  initialTitle,
  initialLocation,
  initialCourtCount,
  initialStatus,
}: {
  sessionId: string;
  initialTitle: string;
  initialLocation: string | null;
  initialCourtCount: number;
  initialStatus: SessionStatus;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [location, setLocation] = useState(initialLocation ?? "");
  const [courtCount, setCourtCount] = useState(initialCourtCount);
  const [status, setStatus] = useState<SessionStatus>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        location,
        courtCount,
        status,
      }),
    });

    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Gagal memperbarui sesi.");
      return;
    }

    setOpen(false);
    router.refresh();
  }

  async function handleDelete() {
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/sessions/${sessionId}`, {
      method: "DELETE",
    });

    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Gagal menghapus sesi.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setConfirmDelete(false);
          setError(null);
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] transition hover:border-[#BEF264]/60 hover:text-[#BEF264]"
      >
        <Pencil className="h-3.5 w-3.5" />
        <span>Edit</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#334155] bg-[#1E293B] p-6 text-[#F8FAFC] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#334155] pb-4">
              <h2 className="text-lg font-extrabold text-[#F8FAFC]">
                Edit Sesi Mabar
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#334155] hover:text-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8]">
                  Nama Sesi
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#BEF264] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#94A3B8]">
                  Lokasi GOR
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Opsional"
                  className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:border-[#BEF264] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#94A3B8]">
                    Jumlah Lapangan
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={courtCount}
                    onChange={(e) => setCourtCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#BEF264] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#94A3B8]">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as SessionStatus)}
                    className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2 text-sm text-[#F8FAFC] focus:border-[#BEF264] focus:outline-none"
                  >
                    <option value="open">Persiapan</option>
                    <option value="ongoing">Berlangsung</option>
                    <option value="completed">Selesai</option>
                  </select>
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/15 p-2.5 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#334155] pt-4">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleDelete}
                      className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-xl border border-[#334155] px-3 py-2 text-xs font-medium text-[#94A3B8]"
                    >
                      Batal
                    </button>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-[#334155] px-4 py-2 text-sm font-medium text-[#94A3B8] hover:bg-[#334155] hover:text-[#F8FAFC]"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl bg-[#BEF264] px-4 py-2 text-sm font-extrabold text-[#0F172A] hover:bg-[#D9F99D] disabled:opacity-50"
                  >
                    {loading ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
