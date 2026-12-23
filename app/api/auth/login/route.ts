import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";

export async function POST(req: Request) {
  const { userId } = await req.json();
  if (!userId || typeof userId !== "string") {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const all = await db.select({ id: users.id, name: users.name, email: users.email }).from(users);
  const needle = userId.toLowerCase();
  const user = all.find(
    (u) =>
      u.id.toLowerCase() === needle ||
      u.name.toLowerCase() === needle ||
      u.email.toLowerCase() === needle,
  );

  if (!user) {
    return NextResponse.json({ error: "user not found" }, { status: 404 });
  }

  const resolvedId = user.id;
  const response = NextResponse.json({ ok: true, userId: resolvedId });
  response.cookies.set(AUTH_COOKIE, resolvedId, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
