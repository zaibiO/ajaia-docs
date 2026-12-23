import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { documents, documentShares } from "@/lib/schema";
import { eq, and } from "drizzle-orm";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; userId: string }> },
) {
  const authUserId = await getAuthUserId();
  if (!authUserId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, userId: shareUserId } = await params;
  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id));

  if (!doc || doc.ownerId !== authUserId) {
    return NextResponse.json({ error: "Forbidden: only owner can unshare" }, { status: 403 });
  }

  await db
    .delete(documentShares)
    .where(and(eq(documentShares.documentId, id), eq(documentShares.userId, shareUserId)));

  return NextResponse.json({ ok: true });
}