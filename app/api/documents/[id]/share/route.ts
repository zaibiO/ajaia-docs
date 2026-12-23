import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { documents, documentShares } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id));

  if (!doc || doc.ownerId !== userId) {
    return NextResponse.json({ error: "Forbidden: only owner can share" }, { status: 403 });
  }

  const { userId: shareUserId, permission } = await req.json();
  if (!shareUserId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const [share] = await db
    .insert(documentShares)
    .values({
      documentId: id,
      userId: shareUserId,
      permission: permission || "edit",
    })
    .returning();

  return NextResponse.json(share, { status: 201 });
}