"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supa/createSupabaseBrowser";

export default function AuthPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const onSend = async () => {
    setLoading(true);
    setStatus(null);
    try {
      if (!email.trim()) {
        setStatus("Please enter your email.");
        return;
      }

      const redirectTo = `${window.location.origin}/auth/continue`;
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo },
      });

      if (error) throw error;
      setStatus("Check your email for the magic link.");
    } catch (e: unknown) {
      setStatus(e instanceof Error ? e.message : "Failed to send magic link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="font-bold tracking-tight text-xl mb-8">digital.soul</div>

        <div className="rounded-md border border-gray-800 bg-white/5 backdrop-blur-xl p-6">
          <h1 className="font-bold tracking-tight text-2xl">Login</h1>
          <p className="mt-2 text-gray-400 text-sm">Magic link via email (test mode).</p>

          <div className="mt-6 text-left">
            <label className="text-sm text-gray-300">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
              placeholder="you@example.com"
            />
          </div>

          <button
            type="button"
            onClick={() => void onSend()}
            disabled={loading}
            className="mt-6 w-full rounded-md bg-white text-black px-4 py-3 text-sm font-semibold tracking-tight transition-transform hover:scale-105 disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send magic link"}
          </button>

          {status ? <div className="mt-4 text-sm text-gray-300">{status}</div> : null}

          <div className="mt-6">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-sm text-gray-400 hover:text-white transition"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

