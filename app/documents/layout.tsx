import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DocumentsNav from "@/components/documents-nav";

export default async function DocumentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  if (!cookieStore.get("userId")?.value) {
    redirect("/login");
  }
  return (
    <div className="min-h-screen bg-zinc-50">
      <DocumentsNav />
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}