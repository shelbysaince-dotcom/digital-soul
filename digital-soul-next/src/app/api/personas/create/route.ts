import { NextResponse } from "next/server";
import { createSupabaseAuthedServerClient } from "@/lib/supa/createSupabaseAuthedServerClient";
import { getAccessTokenAndUserId } from "@/lib/auth/getAccessToken";

type PersonaCreateInput = {
  name: string;
  age: number;
  gender: "Дівчина" | "Хлопець";
  persona_role: string;
  description: string;
  language: string;
  avatarUrl?: string | null;
  quizAnswers?: Record<string, unknown>;
};

function getMaxPersonas(isPremium: boolean, isAdmin: boolean): number {
  if (isAdmin) return Number.MAX_SAFE_INTEGER;
  return isPremium ? 10 : 3;
}

function allowedRolesForGender(gender: PersonaCreateInput["gender"], isPremium: boolean): string[] {
  if (gender === "Дівчина") {
    return isPremium ? ["Друг", "Подруга", "Краща подруга", "Хлопець"] : ["Друг", "Подруга", "Краща подруга"];
  }
  // Хлопець
  return isPremium ? ["Друг", "Кращий друг", "Подруга", "Дівчина"] : ["Друг", "Кращий друг", "Подруга"];
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as PersonaCreateInput;
    const { accessToken, userId } = await getAccessTokenAndUserId();
    if (!accessToken || !userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabase = createSupabaseAuthedServerClient(accessToken);
    const user = { id: userId };

    const profileRes = await supabase
      .from("user_profiles")
      .select("is_premium,is_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (profileRes.error) throw profileRes.error;
    const profile = profileRes.data;

    const isPremium = Boolean(profile?.is_premium);
    const isAdmin = Boolean(profile?.is_admin);

    const { count, error: countError } = await supabase
      .from("personas")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (countError) throw countError;

    const max = getMaxPersonas(isPremium, isAdmin);
    if (count !== null && count >= max) {
      return NextResponse.json({ error: "Persona limit reached" }, { status: 403 });
    }

    const allowedRoles = allowedRolesForGender(body.gender, isPremium);
    if (!allowedRoles.includes(body.persona_role)) {
      return NextResponse.json({ error: "This role requires Premium" }, { status: 403 });
    }

    const { error: insertError } = await supabase.from("personas").insert({
      user_id: user.id,
      name: body.name.trim(),
      age: Math.floor(body.age),
      gender: body.gender,
      persona_role: body.persona_role,
      description: body.description.trim(),
      language: body.language.trim(),
      avatar_url: body.avatarUrl ?? null,
      quiz_answers: body.quizAnswers ?? {},
    });

    if (insertError) throw insertError;
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

