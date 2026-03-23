"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type Persona = {
  id: string;
  name: string;
  gender: string;
  persona_role: string;
  language: string;
  avatar_url: string | null;
};

export default function PersonasPage() {
  const router = useRouter();
  const { status } = useSession();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/auth");
  }, [status, router]);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/personas/list", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { personas?: Persona[] };
        setPersonas(data.personas ?? []);
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-start justify-center px-6 py-10">
      <div className="w-full max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <div className="font-bold tracking-tight">digital.soul</div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.replace("/chat")}
              className="rounded-md border border-gray-800 bg-[#000000] text-white font-semibold tracking-tight px-3 py-2 text-sm transition-transform hover:scale-105"
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => router.replace("/personas/new")}
              className="rounded-md bg-white text-black font-semibold tracking-tight px-4 py-2 text-sm transition-transform hover:scale-105"
            >
              New persona
            </button>
          </div>
        </div>

        <div className="rounded-md border border-gray-800/70 bg-white/5 backdrop-blur-xl p-6">
          <h1 className="font-bold tracking-tight text-2xl">Your personas</h1>
          <p className="mt-2 text-gray-400 text-sm">Select a persona to chat with.</p>

          {loading ? <div className="mt-6 text-sm text-gray-400">Loading...</div> : null}

          {!loading && personas.length === 0 ? (
            <div className="mt-6 text-gray-400 text-sm">No personas yet. Create your first one.</div>
          ) : null}

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {personas.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => router.push(`/chat?personaId=${p.id}`)}
                className="text-left rounded-md border border-gray-800 bg-[#000000] p-4 hover:border-gray-600 transition"
              >
                <div className="flex items-center gap-3">
                  {p.avatar_url ? (
                    <img src={p.avatar_url} alt="" className="h-10 w-10 rounded-md border border-gray-800 object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-md border border-gray-800" />
                  )}
                  <div>
                    <div className="font-bold tracking-tight">{p.name}</div>
                    <div className="text-sm text-gray-400">{p.persona_role}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

