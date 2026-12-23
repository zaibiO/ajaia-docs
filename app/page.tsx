import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function Home() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("userId")?.value;
  if (userId) {
    redirect("/documents");
  }
  redirect("/login");
}
