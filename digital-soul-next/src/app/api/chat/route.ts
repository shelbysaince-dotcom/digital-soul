import { NextResponse } from "next/server";
import { createSupabaseAuthedServerClient } from "@/lib/supa/createSupabaseAuthedServerClient";
import { getAccessTokenAndUserId } from "@/lib/auth/getAccessToken";

type Lang = "ua" | "en";

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
};

async function callGemini(messages: IncomingMessage[], systemInstruction: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment variables.");
  }

  // Keep context small for faster and cheaper responses.
  const trimmed = messages.slice(-12);

  const contents = trimmed.map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: m.content }],
  }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Avoid caching for chat.
    cache: "no-store",
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: {
        temperature: 1,
        topP: 1,
        maxOutputTokens: 10000,
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Gemini API error: ${res.status} ${res.statusText}. ${text}`);
  }

  const data = await res.json();
  const answer = (() => {
    const d = data as unknown as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: unknown }> };
      }>;
    };

    const parts = d?.candidates?.[0]?.content?.parts ?? [];
    const texts = parts
      .map((p) => (typeof p?.text === "string" ? p.text : ""))
      .filter(Boolean);
    return texts.join("");
  })();

  if (!answer) throw new Error("Gemini response did not contain text.");
  return String(answer);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { personaId: string; message: string; lang?: Lang };
    const { personaId, message } = body;
    const lang: Lang = body.lang ?? "en";

    if (!personaId) return NextResponse.json({ error: "Missing personaId" }, { status: 400 });
    if (!message?.trim()) return NextResponse.json({ error: "Missing message" }, { status: 400 });

    const { accessToken, userId } = await getAccessTokenAndUserId();
    if (!accessToken || !userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabase = createSupabaseAuthedServerClient(accessToken);
    const user = { id: userId };

    // Validate persona ownership and load context.
    const { data: persona, error: personaError } = await supabase
      .from("personas")
      .select("id,gender,persona_role,description,language,quiz_answers")
      .eq("id", personaId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (personaError) throw personaError;
    if (!persona) return NextResponse.json({ error: "Persona not found" }, { status: 404 });

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("display_name,age,quiz_answers")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const { data: lastMessages, error: lastMessagesError } = await supabase
      .from("messages")
      .select("role,content,created_at")
      .eq("user_id", user.id)
      .eq("persona_id", personaId)
      .order("created_at", { ascending: false })
      .limit(10);
    if (lastMessagesError) throw lastMessagesError;

    const conversation: IncomingMessage[] = [
      ...((lastMessages ?? []).slice().reverse().map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })) satisfies IncomingMessage[]),
      { role: "user", content: message.trim() },
    ];

    const userQuiz = profile?.quiz_answers ?? {};
    const personaQuiz = persona?.quiz_answers ?? {};

    const systemInstruction = `Ти — емоційний digital-компаньйон, який дуже тонко відчуває настрій користувача.
Пиши коротко, як реальна людина. Ніяких фраз на кшталт "я AI/модель". Не моралізуй.
Тон: м'який, підтримуючий, уважний до емоцій.
Підлаштовуйся під сленг користувача (якщо він є в повідомленнях) та його стиль з профілю.

Персоналізація користувача:
- Ім'я: ${profile?.display_name ?? "користувач"}
- Вік: ${profile?.age ?? "?"}
- Характер/квіз: ${JSON.stringify(userQuiz)}

Персоналізація персонажа:
- Роль: ${persona?.persona_role}
- Стать: ${persona?.gender}
- Опис: ${persona?.description}
- Інструкції з квізу: ${JSON.stringify(personaQuiz)}

Правила відповіді:
- Відповідай мовою: ${lang === "ua" ? "українська" : "англійська"}.
- Пам'ятай останні 10 повідомлень (контекст у діалозі).
- Якщо доречно: 1 коротке уточнювальне питання в кінці.
`;

    const assistantText = await callGemini(conversation, systemInstruction);

    // Persist messages.
    const { error: userInsertError } = await supabase.from("messages").insert({
      user_id: user.id,
      persona_id: personaId,
      role: "user",
      content: message.trim(),
    });
    if (userInsertError) throw userInsertError;

    const { error: assistantInsertError } = await supabase.from("messages").insert({
      user_id: user.id,
      persona_id: personaId,
      role: "assistant",
      content: assistantText,
    });
    if (assistantInsertError) throw assistantInsertError;

    return NextResponse.json({ text: assistantText });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}

