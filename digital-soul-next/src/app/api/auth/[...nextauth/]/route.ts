import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { User } from "next-auth";

type SupabaseUser = {
  id: string;
  email?: string | null;
};

async function fetchSupabaseUserByAccessToken(accessToken: string): Promise<SupabaseUser> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase env vars.");
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Supabase user fetch failed: ${res.status}`);
  }

  const data = (await res.json()) as { id?: string; email?: string | null };
  if (!data.id) throw new Error("Supabase returned user without id.");
  return { id: data.id, email: data.email };
}

const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "supabase",
      credentials: {
        accessToken: { label: "accessToken", type: "text" },
      },
      async authorize(credentials) {
        const accessToken = credentials?.accessToken;
        if (!accessToken) return null;

        const user = await fetchSupabaseUserByAccessToken(accessToken);
        // NextAuth expects a plain user object.
        return {
          id: user.id,
          email: user.email ?? null,
          name: null,
        } as User;
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) session.user.id = token.userId;
      return session;
    },
  },
  pages: {
    signIn: "/auth",
  },
});

export { handler as GET, handler as POST };

