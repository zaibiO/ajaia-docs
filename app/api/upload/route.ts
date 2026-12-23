import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { documents } from "@/lib/schema";
import mammoth from "mammoth";
import { eq } from "drizzle-orm";
import { htmlToTiptapJSON, textToTiptapJSON } from "@/lib/htmlToTiptap";

const ALLOWED_EXTENSIONS = [".md", ".txt", ".docx"];

function getExtension(filename: string): string {
  return filename.slice(filename.lastIndexOf(".")).toLowerCase();
}

export async function POST(req: Request) {
  const userId = await getAuthUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = getExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return NextResponse.json(
      { error: "Unsupported file type. Use .md, .txt, or .docx" },
      { status: 400 },
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  let content: any;

  if (ext === ".docx") {
    const result = await (mammoth as any).convertToHtml({ buffer: Buffer.from(arrayBuffer) });
    const html = result.value;
    content = htmlToTiptapJSON(html);
  } else {
    // .md or .txt: read as text
    const text = new TextDecoder().decode(arrayBuffer);
    content = textToTiptapJSON(text);
  }

  const [doc] = await db
    .insert(documents)
    .values({
      title: file.name.replace(/\.[^/.]+$/, "") || "Untitled",
      content,
      ownerId: userId,
    })
    .returning();

  return NextResponse.json(doc, { status: 201 });
}