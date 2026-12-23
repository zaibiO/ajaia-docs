import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db, schema } from "@/lib/db";
import { documents, users, documentShares } from "@/lib/schema";
import { eq, and } from "drizzle-orm";
import DocumentEditor from "@/components/document-editor";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const userId = cookieStore.get("userId")?.value;
  if (!userId) {
    redirect("/login");
  }

  const [doc] = await db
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
    .leftJoin(documentShares, and(
      eq(documentShares.documentId, documents.id),
      eq(documentShares.userId, userId),
    ))
    .leftJoin(users, eq(users.id, documents.ownerId))
    .where(eq(documents.id, id));

  if (!doc) {
    notFound();
  }

  const isOwner = doc.ownerId === userId;
  const canView = isOwner || !!doc.permission;
  if (!canView) {
    notFound();
  }

  return (
    <DocumentEditor
      document={{
        id: doc.id,
        title: doc.title,
        content: doc.content,
        ownerId: doc.ownerId,
        ownerName: doc.ownerName ?? undefined,
        permission: doc.permission ?? undefined,
        updatedAt: doc.updatedAt?.toISOString() ?? "",
      }}
      userId={userId}
      isOwner={isOwner}
      canEdit={isOwner || doc.permission === "edit"}
    />
  );
}
