"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { getSupabaseBrowserClient } from "@/lib/supa/createSupabaseBrowser";

type Gender = "Дівчина" | "Хлопець";

type QuizAnswers = Record<string, unknown>;

export default function PersonaNewPage() {
  const router = useRouter();
  const { status } = useSession();
  const bucket = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET;

  const [loading, setLoading] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  const [gender, setGender] = useState<Gender>("Дівчина");
  const [personaRole, setPersonaRole] = useState<string>("Друг");
  const [name, setName] = useState("");
  const [age, setAge] = useState<number>(20);
  const [language, setLanguage] = useState<string>("uk");
  const [description, setDescription] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers>({
    q1: "",
    q2: "",
    q3: "",
    q4: "",
    q5: "",
  });

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/auth");
  }, [status, router]);

  useEffect(() => {
    const run = async () => {
      const res = await fetch("/api/onboarding/status", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { isPremium?: boolean };
      setIsPremium(Boolean(data.isPremium));
    };
    void run();
  }, []);

  const roleOptions = useMemo(() => {
    if (gender === "Дівчина") {
      return isPremium ? ["Друг", "Подруга", "Краща подруга", "Хлопець"] : ["Друг", "Подруга", "Краща подруга"];
    }
    return isPremium ? ["Друг", "Кращий друг", "Подруга", "Дівчина"] : ["Друг", "Кращий друг", "Подруга"];
  }, [gender, isPremium]);

  useEffect(() => {
    if (!roleOptions.includes(personaRole)) {
      setPersonaRole(roleOptions[0]);
    }
  }, [roleOptions, personaRole]);

  const canSubmit = name.trim().length > 1 && description.trim().length > 5;

  const uploadAvatar = async (file: File) => {
    if (!bucket) throw new Error("Missing NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET.");
    const path = `personas/${crypto.randomUUID()}-${file.name}`;
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) throw error;

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
  };

  const onCreate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/personas/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          name,
          age,
          gender,
          persona_role: personaRole,
          description,
          language,
          avatarUrl,
          quizAnswers,
        }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? `Create failed: ${res.status}`);
      }

      router.replace("/chat");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="font-bold tracking-tight">digital.soul</div>
          <div className="text-sm text-gray-400">Create Personality</div>
        </div>

        <div className="rounded-md border border-gray-800/70 bg-white/5 backdrop-blur-xl p-6">
          <h1 className="font-bold tracking-tight text-2xl">Новий AI-друг</h1>
          <p className="mt-2 text-gray-400 text-sm">Premium відкриває додаткові ролі.</p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-sm text-gray-300">Аватар персонажа (Storage)</label>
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
                <img
                  src={avatarUrl}
                  alt="persona avatar"
                  className="mt-3 h-20 w-20 rounded-md border border-gray-800 object-cover"
                />
              ) : null}
            </div>

            <div>
              <label className="text-sm text-gray-300">Стать</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
              >
                <option value="Дівчина">Дівчина</option>
                <option value="Хлопець">Хлопець</option>
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-300">Роль</label>
              <select
                value={personaRole}
                onChange={(e) => setPersonaRole(e.target.value)}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
              >
                {roleOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-300">Імʼя</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
                placeholder="Напр.: Мія"
              />
            </div>
            <div>
              <label className="text-sm text-gray-300">Вік</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-sm text-gray-300">Мова спілкування</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600"
              >
                <option value="uk">Українська</option>
                <option value="en">English</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-sm text-gray-300">Опис характеру</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600 min-h-[110px]"
                placeholder="Опиши, як він/вона підтримує, що подобається, який стиль..."
              />
            </div>
          </div>

          <div className="mt-7">
            <h2 className="font-bold tracking-tight text-lg">Квіз (5 питань)</h2>
            <p className="mt-2 text-gray-400 text-sm">Запамʼятай: відповіді стануть інструкціями для AI.</p>

            <div className="mt-5 space-y-4">
              {[
                "Як твій персонаж заспокоює тебе?",
                "Які слова/фрази він/вона використовує найчастіше?",
                "Що він/вона вважає недопустимим у спілкуванні?",
                "Як реагує на сум/тривогу?",
                "Як виглядає ідеальний вечір розмови?",
              ].map((label, idx) => {
                const key = `q${idx + 1}` as keyof QuizAnswers;
                return (
                  <div key={key}>
                    <label className="text-sm text-gray-300">{label}</label>
                    <textarea
                      value={String(quizAnswers[key] ?? "")}
                      onChange={(e) => setQuizAnswers((q) => ({ ...q, [key]: e.target.value }))}
                      className="mt-2 w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white outline-none focus:border-gray-600 min-h-[70px]"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => router.replace("/personas")}
              className="rounded-md border border-gray-800 bg-[#000000] text-white font-semibold tracking-tight px-4 py-2 text-sm transition-transform hover:scale-105"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => void onCreate()}
              disabled={!canSubmit || loading}
              className="rounded-md bg-white text-black font-semibold tracking-tight px-5 py-2 text-sm transition-transform hover:scale-105 disabled:opacity-60"
            >
              {loading ? "Creating..." : "Create"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

