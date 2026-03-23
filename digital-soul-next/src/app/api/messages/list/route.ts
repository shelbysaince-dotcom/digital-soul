import { NextResponse } from "next/server";
import { createSupabaseAuthedServerClient } from "@/lib/supa/createSupabaseAuthedServerClient";
import { getAccessTokenAndUserId } from "@/lib/auth/getAccessToken";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const personaId = url.searchParams.get("personaId");
    if (!personaId) return NextResponse.json({ error: "Missing personaId" }, { status: 400 });

    const { accessToken, userId } = await getAccessTokenAndUserId();
    if (!accessToken || !userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabase = createSupabaseAuthedServerClient(accessToken);
    const user = { id: userId };

    // Validate persona ownership.
    const { data: persona, error: personaError } = await supabase
      .from("personas")
      .select("id")
      .eq("id", personaId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (personaError) throw personaError;
    if (!persona) return NextResponse.json({ error: "Persona not found" }, { status: 404 });

    const { data: messages, error: messagesError } = await supabase
      .from("messages")
      .select("id,role,content,created_at")
      .eq("user_id", user.id)
      .eq("persona_id", personaId)
      .order("created_at", { ascending: true })
      .limit(80);

    if (messagesError) throw messagesError;
    return NextResponse.json({ messages: messages ?? [] });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

