import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { users, documents, documentShares } from "@/lib/schema";
import { eq, and } from "drizzle-orm";

export async function GET(req: Request) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "owned";

  let result;
  if (scope === "shared") {
    result = await db
      .select({
        id: documents.id,
        title: documents.title,
        content: documents.content,
        ownerId: documents.ownerId,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
        ownerName: users.name,
        permission: documentShares.permission,
      })
      .from(documents)
      .innerJoin(documentShares, eq(documentShares.documentId, documents.id))
      .innerJoin(users, eq(users.id, documents.ownerId))
      .where(eq(documentShares.userId, userId));
  } else {
    result = await db
      .select({
        id: documents.id,
        title: documents.title,
        content: documents.content,
        ownerId: documents.ownerId,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
        ownerName: users.name,
      })
      .from(documents)
      .innerJoin(users, eq(users.id, documents.ownerId))
      .where(eq(documents.ownerId, userId));
  }

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, content } = await req.json();
  const [doc] = await db
    .insert(documents)
    .values({
      title: title || "Untitled",
      content: content || { type: "doc", content: [] },
      ownerId: userId,
    })
    .returning();

  return NextResponse.json(doc, { status: 201 });
}