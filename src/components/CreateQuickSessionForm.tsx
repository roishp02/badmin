"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";

export function CreateQuickSessionForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [courtCount, setCourtCount] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, location, courtCount }),
    });

    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Gagal membuat sesi mabar.");
      return;
    }

    setOpen(false);
    setTitle("");
    setLocation("");
    setCourtCount(2);
    if (data.session?.id) {
      router.push(`/sessions/${data.session.id}`);
    } else {
      router.refresh();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#BEF264] px-5 py-2.5 text-sm font-extrabold text-[#0F172A] shadow-sm transition hover:bg-[#D9F99D] sm:w-auto"
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        <span>Buat Sesi Mabar Baru</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#334155] bg-[#1E293B] p-6 text-[#F8FAFC] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#334155] pb-4">
              <h2 className="text-lg font-extrabold text-[#F8FAFC]">
                Buat Sesi Mabar Baru
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#334155] hover:text-[#F8FAFC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8]">
                  Nama Sesi Mabar
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Mabar Selasa Malam"
                  className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:border-[#BEF264] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#94A3B8]">
                    Lokasi GOR (Opsional)
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="GOR Senayan"
                    className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:border-[#BEF264] focus:outline-none"
                  />
                </div>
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
                    className="mt-1 w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#BEF264] focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/15 p-2.5 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-[#334155] px-4 py-2 text-sm font-medium text-[#94A3B8] hover:bg-[#334155] hover:text-[#F8FAFC]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-[#BEF264] px-4 py-2 text-sm font-extrabold text-[#0F172A] hover:bg-[#D9F99D] disabled:opacity-50"
                >
                  {loading ? "Membuat..." : "Buat & Kelola"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
