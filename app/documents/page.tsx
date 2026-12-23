import { db } from "@/lib/db";
import { documents } from "@/lib/schema";
import DocumentsClient, { type Doc } from "@/components/documents-client";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const allDocs = await db.select().from(documents);

  const mapped: Doc[] = allDocs.map((d) => ({
    id: d.id,
    title: d.title,
    content: d.content,
    ownerId: d.ownerId,
    createdAt: d.createdAt?.toISOString() ?? "",
    updatedAt: d.updatedAt?.toISOString() ?? "",
    ownerName: "",
    permission: "",
  }));

  return <DocumentsClient initialDocuments={mapped} />;
}

