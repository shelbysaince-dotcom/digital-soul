"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { getSupabaseBrowserClient } from "@/lib/supa/createSupabaseBrowser";

type QuizAnswers = {
  temperament?: string;
  values?: string;
  emotionalSensitivity?: string;
  communicationStyle?: string;
  boundaries?: string;
};

export default function SetupPage() {
  const router = useRouter();
  const { status } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState<number>(18);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<QuizAnswers>({
    temperament: "ambivert",
    values: "",
    emotionalSensitivity: "",
    communicationStyle: "",
    boundaries: "",
  });

  const bucket = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET;

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/auth");
  }, [status, router]);

  const canSubmit = displayName.trim().length > 1 && Number.isFinite(age) && age > 0;

  const uploadAvatar = async (file: File) => {
    if (!bucket) throw new Error("Missing NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET env var.");

    const userFolder = "avatars";
    const path = `${userFolder}/${crypto.randomUUID()}-${file.name}`;

    const supabase = getSupabaseBrowserClient();

    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true, contentType: file.type });

    if (error) throw error;

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
  };

  const onSave = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          displayName,
          age,
          avatarUrl,
          quiz,
        }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          router.replace("/auth");
          return;
        }
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(err?.error ?? `Save failed: ${res.status}`);
        return;
      }

      router.replace("/personas/new");
    } finally {
      setLoading(false);
    }
  };

  const quizInputs = useMemo(() => {
    return (
      <div className="space-y-4">
        <div>
          <label className="text-sm text-gray-300">Темперамент</label>
          <select
            value={quiz.temperament}
            onChange={(e) => setQuiz((q) => ({ ...q, temperament: e.target.value }))}
            className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
          >
            <option value="introvert">Інтроверт</option>
            <option value="ambivert">Амбіверт</option>
            <option value="extrovert">Екстраверт</option>
          </select>
        </div>

        <div>
          <label className="text-sm text-gray-300">Цінності (2-3 приклади)</label>
          <input
            value={quiz.values ?? ""}
            onChange={(e) => setQuiz((q) => ({ ...q, values: e.target.value }))}
            className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
            placeholder="Напр.: свобода, чесність, розвиток"
          />
        </div>

        <div>
          <label className="text-sm text-gray-300">Емоційна чутливість</label>
          <input
            value={quiz.emotionalSensitivity ?? ""}
            onChange={(e) => setQuiz((q) => ({ ...q, emotionalSensitivity: e.target.value }))}
            className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
            placeholder="Напр.: люблю мʼякі слова, важко, коли ігнорують"
          />
        </div>

        <div>
          <label className="text-sm text-gray-300">Стиль комунікації</label>
          <input
            value={quiz.communicationStyle ?? ""}
            onChange={(e) => setQuiz((q) => ({ ...q, communicationStyle: e.target.value }))}
            className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
            placeholder="Напр.: коротко, з емпатією, без повчань"
          />
        </div>

        <div>
          <label className="text-sm text-gray-300">Границі / що не робити</label>
          <textarea
            value={quiz.boundaries ?? ""}
            onChange={(e) => setQuiz((q) => ({ ...q, boundaries: e.target.value }))}
            className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600 min-h-[90px]"
            placeholder="Напр.: не підколювати, не критикувати"
          />
        </div>
      </div>
    );
  }, [quiz]);

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center px-6">
      <div className="w-full max-w-2xl py-10">
        <div className="flex items-center justify-between mb-6">
          <div className="font-bold tracking-tight">digital.soul</div>
          <div className="text-sm text-gray-400">Setup Yourself</div>
        </div>

        <div className="rounded-md border border-gray-800/70 bg-white/5 backdrop-blur-xl p-6">
          <h1 className="font-bold tracking-tight text-2xl">Налаштуй профіль</h1>
          <p className="mt-2 text-gray-400 text-sm">Це допоможе твоєму AI-напарнику відчувати тебе точніше.</p>

          {error ? <div className="mt-4 text-sm text-gray-300">{error}</div> : null}

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-sm text-gray-300">Аватар (Supabase Storage)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  void uploadAvatar(f).catch(() => {});
                }}
                className="mt-2 w-full text-sm text-gray-300"
              />
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="mt-3 h-20 w-20 rounded-md border border-gray-800 object-cover" />
              ) : null}
            </div>

            <div>
              <label className="text-sm text-gray-300">Імʼя</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
                placeholder="Твоє імʼя"
              />
            </div>
            <div>
              <label className="text-sm text-gray-300">Вік</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
                placeholder="18"
              />
            </div>
          </div>

          <div className="mt-7">{quizInputs}</div>

          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => router.replace("/chat")}
              className="rounded-md border border-gray-800 bg-[#000000] text-white font-semibold tracking-tight px-4 py-2 text-sm transition-transform hover:scale-105"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={!canSubmit || loading}
              className="rounded-md bg-white text-black font-semibold tracking-tight px-5 py-2 text-sm transition-transform hover:scale-105 disabled:opacity-60"
            >
              {loading ? "Saving..." : "Continue"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

