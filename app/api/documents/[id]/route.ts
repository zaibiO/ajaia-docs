import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { users, documents, documentShares } from "@/lib/schema";
import { eq, and } from "drizzle-orm";

async function checkAccess(documentId: string, userId: string, requireEdit = false) {
  const [doc] = await db
    .select({
      id: documents.id,
      ownerId: documents.ownerId,
      permission: documentShares.permission,
    })
    .from(documents)
    .leftJoin(documentShares, and(
      eq(documentShares.documentId, documents.id),
      eq(documentShares.userId, userId),
    ))
    .where(eq(documents.id, documentId));

  if (!doc) return null;

  const isOwner = doc.ownerId === userId;
  if (isOwner) return { ...doc, permission: "edit" };

  if (!requireEdit && doc.permission) {
    return { ...doc, permission: doc.permission };
  }

  if (requireEdit && doc.permission === "edit") {
    return { ...doc, permission: "edit" };
  }

  return null;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const access = await checkAccess(id, userId);
  if (!access) {
    return NextResponse.json({ error: "Not found or no access" }, { status: 404 });
  }

  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id));

  return NextResponse.json(doc);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const access = await checkAccess(id, userId, true);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { title, content } = await req.json();
  const [doc] = await db
    .update(documents)
    .set({
      ...(title !== undefined ? { title } : {}),
      ...(content !== undefined ? { content } : {}),
      updatedAt: new Date(),
    })
    .where(eq(documents.id, id))
    .returning();

  return NextResponse.json(doc);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const access = await checkAccess(id, userId, true);
  if (!access || access.ownerId !== userId) {
    return NextResponse.json({ error: "Forbidden: only owner can delete" }, { status: 403 });
  }

  await db.delete(documents).where(eq(documents.id, id));
  return NextResponse.json({ ok: true });
}