import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db, schema } from "@/lib/db";
import { users, documents } from "@/lib/schema";

const SAMPLE_CONTENT = {
  type: "doc" as const,
  content: [
    {
      type: "heading" as const,
      attrs: { level: 1 },
      content: [{ type: "text" as const, text: "Welcome to Ajaia Docs" }],
    },
    {
      type: "paragraph" as const,
      content: [
        { type: "text" as const, text: "This is a sample document with " },
        { type: "text" as const, text: "bold", marks: [{ type: "bold" as const }] },
        { type: "text" as const, text: ", " },
        { type: "text" as const, text: "italic", marks: [{ type: "italic" as const }] },
        { type: "text" as const, text: ", and " },
        { type: "text" as const, text: "underlined", marks: [{ type: "underline" as const }] },
        { type: "text" as const, text: " text." },
      ],
    },
    {
      type: "bulletList" as const,
      content: [
        {
          type: "listItem" as const,
          content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text: "Item 1" }] }],
        },
        {
          type: "listItem" as const,
          content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text: "Item 2" }] }],
        },
      ],
    },
  ],
};

async function main() {
  const [alice, bob, carol] = await db
    .insert(users)
    .values([
      { name: "Alice", email: "alice@ajaia.test" },
      { name: "Bob", email: "bob@ajaia.test" },
      { name: "Carol", email: "carol@ajaia.test" },
    ])
    .returning();

  await db.insert(documents).values({
    title: "Welcome to Ajaia Docs",
    content: SAMPLE_CONTENT,
    ownerId: alice.id,
  });

  console.log("Seed complete:");
  console.log(`  - alice (${alice.id})`);
  console.log(`  - bob (${bob.id})`);
  console.log(`  - carol (${carol.id})`);
  console.log(`  - sample doc owned by alice`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});