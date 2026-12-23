import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const cookieStore = await cookies();
  if (cookieStore.get("userId")?.value) {
    redirect("/documents");
  }

  let allUsers;
  try {
    allUsers = await db.select().from(users);
  } catch (err) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
        <div className="w-full max-w-md bg-white rounded-lg shadow p-6">
          <h1 className="text-2xl font-semibold text-zinc-900">Sign in to Ajaia Docs</h1>
          <p className="text-center text-red-600 mb-6">
            Unable to load users: {err instanceof Error ? err.message : String(err)}
          </p>
        </div>
      </div>
    );
  }

  return <LoginForm users={allUsers} />;
}