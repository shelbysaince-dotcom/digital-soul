import { NextResponse } from "next/server";
import { createSupabaseAuthedServerClient } from "@/lib/supa/createSupabaseAuthedServerClient";
import { getAccessTokenAndUserId } from "@/lib/auth/getAccessToken";

export async function GET() {
  try {
    const { accessToken, userId } = await getAccessTokenAndUserId();
    if (!accessToken || !userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabase = createSupabaseAuthedServerClient(accessToken);
    const user = { id: userId };

    const { data: personas, error: personasError } = await supabase
      .from("personas")
      .select("id,name,age,gender,persona_role,language,description,avatar_url,created_at,quiz_answers")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (personasError) throw personasError;
    return NextResponse.json({ personas: personas ?? [] });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

