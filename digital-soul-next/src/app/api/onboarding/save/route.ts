import { NextResponse } from "next/server";
import { createSupabaseAuthedServerClient } from "@/lib/supa/createSupabaseAuthedServerClient";
import { getAccessTokenAndUserId } from "@/lib/auth/getAccessToken";

type QuizAnswers = Record<string, unknown>;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      displayName: string;
      age: number;
      avatarUrl?: string | null;
      quiz?: QuizAnswers;
    };

    if (!body.displayName?.trim()) {
      return NextResponse.json({ error: "Missing displayName" }, { status: 400 });
    }
    if (!Number.isFinite(body.age) || body.age <= 0) {
      return NextResponse.json({ error: "Invalid age" }, { status: 400 });
    }

    const { accessToken, userId } = await getAccessTokenAndUserId();
    if (!accessToken || !userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createSupabaseAuthedServerClient(accessToken);
    const user = { id: userId };

    const { error: upsertError } = await supabase
      .from("user_profiles")
      .upsert(
        {
          id: user.id,
          display_name: body.displayName.trim(),
          age: Math.floor(body.age),
          avatar_url: body.avatarUrl ?? null,
          quiz_answers: body.quiz ?? {},
        },
        { onConflict: "id" }
      );

    if (upsertError) throw upsertError;

    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

