"use client";

import { useRouter } from "next/navigation";

export default function DocumentsNav() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <nav className="bg-white border-b border-zinc-200 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-bold text-zinc-800">Ajaia Docs</span>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="/documents"
            className="px-4 py-2 text-sm font-medium text-zinc-900 bg-zinc-100 rounded hover:bg-zinc-200"
          >
            Documents
          </a>
          <form
            action="/api/auth/logout"
            method="POST"
            onSubmit={(e) => {
              e.preventDefault();
              handleLogout();
            }}
          >
            <button className="px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}