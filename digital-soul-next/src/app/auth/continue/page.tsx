"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supa/createSupabaseBrowser";
import { signIn } from "next-auth/react";

export default function AuthContinuePage() {
  const router = useRouter();
  const [status, setStatus] = useState("Signing you in...");

  useEffect(() => {
    const run = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        const accessToken = data?.session?.access_token;
        const refreshToken = data?.session?.refresh_token;

        if (!accessToken) {
          setStatus("No Supabase session found. Please try login again.");
          return;
        }

        setStatus("Creating session...");
        await signIn("credentials", { accessToken, refreshToken, redirect: false });

        router.replace("/setup");
      } catch {
        setStatus("Failed to complete sign in. Please try again.");
      }
    };

    void run();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center px-6">
      <div className="w-full max-w-md rounded-md border border-gray-800 bg-white/5 backdrop-blur-xl p-6 text-center">
        <div className="font-bold tracking-tight text-xl mb-2">digital.soul</div>
        <div className="text-sm text-gray-400">{status}</div>
      </div>
    </div>
  );
}

