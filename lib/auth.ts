import { cookies } from "next/headers";

export const AUTH_COOKIE = "userId";

export async function getAuthUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE)?.value ?? null;
}