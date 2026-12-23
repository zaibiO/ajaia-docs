"use client";

import { useRouter } from "next/navigation";

interface LoginFormProps {
  users: Array<{ id: string; name: string; email: string }>;
}

export default function LoginForm({ users }: LoginFormProps) {
  const router = useRouter();

  const handleLogin = async (userId: string) => {
    await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    router.push("/documents");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-semibold text-zinc-900">Sign in to Ajaia Docs</h1>
        <p className="text-center text-zinc-600 mb-8">Select a user to continue</p>
        <div className="space-y-3">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => handleLogin(user.id)}
              className="w-full py-3 px-4 border border-zinc-200 rounded-lg text-left hover:bg-zinc-50 hover:border-zinc-300 transition-colors text-zinc-800 font-medium"
            >
              <div className="font-semibold">{user.name}</div>
              <div className="text-sm text-zinc-500">{user.email}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}