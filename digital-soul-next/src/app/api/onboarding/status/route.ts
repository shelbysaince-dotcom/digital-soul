import { NextResponse } from "next/server";
import { createSupabaseAuthedServerClient } from "@/lib/supa/createSupabaseAuthedServerClient";
import { getAccessTokenAndUserId } from "@/lib/auth/getAccessToken";

export async function GET() {
  try {
    const { accessToken, userId } = await getAccessTokenAndUserId();
    if (!accessToken || !userId) return NextResponse.json({ authenticated: false }, { status: 401 });

    const supabase = createSupabaseAuthedServerClient(accessToken);
    const user = { id: userId };

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("id,is_premium,is_admin,display_name,age,avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;

    const { count: personasCount, error: personasCountError } = await supabase
      .from("personas")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if (personasCountError) throw personasCountError;

    const profileExists = Boolean(profile?.id);
    return NextResponse.json({
      authenticated: true,
      profileExists,
      personasCount: personasCount ?? 0,
      isPremium: Boolean(profile?.is_premium),
      isAdmin: Boolean(profile?.is_admin),
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 }
    );
  }
}

