import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/nextauth";

export async function getAccessTokenAndUserId() {
  const session = await getServerSession(authOptions);
  const accessToken = session?.user?.accessToken;
  const userId = session?.user?.id;

  return { accessToken: accessToken ?? null, userId: userId ?? null };
}

