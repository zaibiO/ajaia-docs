import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const BASE = "http://localhost:3000";

let failures = 0;
let passes = 0;

function pass(name: string) {
  passes++;
  console.log(`PASS: ${name}`);
}
function fail(name: string, detail: string) {
  failures++;
  console.log(`FAIL: ${name} — ${detail}`);
}

type Json = any;

// Minimal cookie jar
const cookies = new Map<string, string>();

function setCookiesFromResponse(headers: Headers) {
  const setCookie = headers.get("set-cookie");
  if (!setCookie) return;
  for (const part of setCookie.split(",")) {
    const kv = part.split(";")[0].trim();
    const eq = kv.indexOf("=");
    if (eq > 0) {
      cookies.set(kv.slice(0, eq), kv.slice(eq + 1));
    }
  }
}

function cookieHeader(): string | undefined {
  if (cookies.size === 0) return undefined;
  return Array.from(cookies.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
}

async function request(path: string, opts: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  if (opts.headers) {
    for (const [k, v] of Object.entries(opts.headers as Record<string, string>)) {
      headers[k] = v;
    }
  }
  const ch = cookieHeader();
  if (ch) headers["Cookie"] = ch;
  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  setCookiesFromResponse(res.headers);
  return res;
}

async function json<T = any>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text as unknown as T;
  }
}

// ---- minimal docx fixture (built with jszip) ----
let DOCX_FIXTURE: Buffer;

async function buildDocx(): Promise<Buffer> {
  const JSZip = require("jszip");
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  zip.file(
    "_rels/.rels",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  zip.file(
    "word/document.xml",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t xml:space="preserve">Hello from docx</w:t></w:r></w:p></w:body></w:document>',
  );
  zip.file(
    "word/_rels/document.xml.rels",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>',
  );
  const buf = await zip.generateAsync({ type: "nodebuffer" });
  return buf;
}

// ---- tipTap content ----
const TIPTAP_CONTENT = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "E2E Heading" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "This is " },
        { type: "text", text: "bold", marks: [{ type: "bold" }] },
        { type: "text", text: " and " },
        { type: "text", text: "italic", marks: [{ type: "italic" }] },
      ],
    },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item A" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item B" }] }] },
      ],
    },
  ],
};

async function main() {
  DOCX_FIXTURE = await buildDocx();
  let aliceId: string | null = null;
  let bobId: string | null = null;
  let carolId: string | null = null;
  const createdDocs: string[] = [];

  // Step 1: GET /api/auth/me unauth -> 401
  {
    cookies.clear();
    const res = await request("/api/auth/me");
    const body = await json(res);
    if (res.status === 401) pass("1 GET /api/auth/me unauth -> 401");
    else fail("1 GET /api/auth/me unauth", `status ${res.status} body ${JSON.stringify(body)}`);
  }

  // Step 2: POST /api/auth/login as alice -> 200 + cookie
  {
    const res = await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "alice" }),
    });
    const body = await json(res);
    const me = await json(await request("/api/auth/me"));
    aliceId = me.id;
    if (res.status === 200 && body.ok && aliceId) {
      pass("2 POST /api/auth/login as alice -> 200 + cookie");
    } else {
      fail("2 POST /api/auth/login as alice", `status ${res.status} body ${JSON.stringify(body)} me ${JSON.stringify(me)}`);
    }
  }

  // Step 3: GET /api/documents?scope=owned as alice -> includes seeded "Welcome to Ajaia Docs"
  {
    const res = await request("/api/documents?scope=owned");
    const body = await json(res);
    const found = Array.isArray(body) && body.some((d: Json) => d.title === "Welcome to Ajaia Docs");
    if (res.status === 200 && found) pass("3 GET /api/documents?scope=owned includes seeded doc");
    else fail("3 GET /api/documents?scope=owned", `status ${res.status} body ${JSON.stringify(body)}`);
  }

  // Step 4: POST /api/documents create "E2E Test Doc" -> returns id
  {
    const res = await request("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "E2E Test Doc" }),
    });
    const body = await json(res);
    if (res.status === 201 && body.id) {
      createdDocs.push(body.id);
      pass("4 POST /api/documents create -> returns id " + body.id);
    } else {
      fail("4 POST /api/documents create", `status ${res.status} body ${JSON.stringify(body)}`);
    }
  }

  // Step 5: PATCH rename + TipTap content -> GET returns updated
  const patchDocId = createdDocs[createdDocs.length - 1];
  {
    const res = await request(`/api/documents/${patchDocId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "E2E Renamed", content: TIPTAP_CONTENT }),
    });
    const updated = await json(res);
    if (res.status !== 200 || !updated.id) {
      fail("5 PATCH /api/documents/[id]", `status ${res.status} body ${JSON.stringify(updated)}`);
    } else {
      const getRes = await request(`/api/documents/${patchDocId}`);
      const got = await json(getRes);
      const ok =
        getRes.status === 200 &&
        got.title === "E2E Renamed" &&
        got.content?.type === "doc" &&
        got.content.content.some((c: Json) => c.type === "heading") &&
        got.content.content.some((c: Json) => c.type === "bulletList");
      if (ok) pass("5 PATCH + GET returns updated TipTap content");
      else fail("5 PATCH + GET returns updated", `GET status ${getRes.status} body ${JSON.stringify(got)}`);
    }
  }

  // Step 6: POST /api/upload .md -> creates doc
  {
    const form = new FormData();
    form.append("file", new File(["# Hello MD\n\nsome markdown"], "test.md", { type: "text/markdown" }));
    const res = await request("/api/upload", { method: "POST", body: form });
    const body = await json(res);
    if (res.status === 201 && body.id) {
      createdDocs.push(body.id);
      pass("6 POST /api/upload .md -> creates doc");
    } else {
      fail("6 POST /api/upload .md", `status ${res.status} body ${JSON.stringify(body)}`);
    }
  }

  // Step 7: POST /api/upload .txt -> creates doc
  {
    const form = new FormData();
    form.append("file", new File(["plain text file"], "notes.txt", { type: "text/plain" }));
    const res = await request("/api/upload", { method: "POST", body: form });
    const body = await json(res);
    if (res.status === 201 && body.id) {
      createdDocs.push(body.id);
      pass("7 POST /api/upload .txt -> creates doc");
    } else {
      fail("7 POST /api/upload .txt", `status ${res.status} body ${JSON.stringify(body)}`);
    }
  }

  // Step 8: POST /api/upload .docx -> creates doc
  {
    const form = new FormData();
    form.append("file", new File([Uint8Array.from(DOCX_FIXTURE)], "document.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
    const res = await request("/api/upload", { method: "POST", body: form });
    const body = await json(res);
    if (res.status === 201 && body.id) {
      createdDocs.push(body.id);
      pass("8 POST /api/upload .docx -> creates doc");
    } else {
      fail("8 POST /api/upload .docx", `status ${res.status} body ${JSON.stringify(body)}`);
    }
  }

  // Step 9: POST /api/upload .pdf -> 400 (not 500)
  {
    const form = new FormData();
    form.append("file", new File([Uint8Array.from(Buffer.from("%PDF-1.4 fake"))], "bad.pdf", { type: "application/pdf" }));
    const res = await request("/api/upload", { method: "POST", body: form });
    await json(res);
    if (res.status === 400) pass("9 POST /api/upload .pdf -> 400");
    else fail("9 POST /api/upload .pdf", `expected 400 got ${res.status}`);
  }

  // Capture bob and carol ids before sharing
  {
    cookies.clear();
    const res = await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "bob" }),
    });
    await json(res);
    const me = await json(await request("/api/auth/me"));
    bobId = me.id;

    cookies.clear();
    const res2 = await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "carol" }),
    });
    await json(res2);
    const me2 = await json(await request("/api/auth/me"));
    carolId = me2.id;

    cookies.clear();
    await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "alice" }),
    });
  }

  // Step 10: POST /api/documents/[id]/share as alice to bob -> 200
  const shareTarget = patchDocId;
  {
    const res = await request(`/api/documents/${shareTarget}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: bobId, permission: "edit" }),
    });
    const body = await json(res);
    if (res.status === 200 || res.status === 201) {
      pass("10 POST /api/documents/[id]/share as alice to bob -> 200");
    } else {
      fail("10 POST /api/documents/[id]/share as alice to bob", `status ${res.status} body ${JSON.stringify(body)}`);
    }
  }

  // Step 11: Login as bob -> shared includes doc -> GET doc -> 200 -> PATCH succeeds
  {
    cookies.clear();
    const res = await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "bob" }),
    });
    await json(res);
    const me = await json(await request("/api/auth/me"));
    bobId = me.id;

    const shared = await request("/api/documents?scope=shared");
    const sharedBody = await json(shared);
    const inShared = Array.isArray(sharedBody) && sharedBody.some((d: Json) => d.id === shareTarget);
    const getRes = await request(`/api/documents/${shareTarget}`);
    const got = await json(getRes);
    const patchRes = await request(`/api/documents/${shareTarget}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Bob Edited" }),
    });
    const patched = await json(patchRes);

    if (shared.status === 200 && inShared && getRes.status === 200 && got.id === shareTarget && patchRes.status === 200 && patched.title === "Bob Edited") {
      pass("11 bob shared doc visible + GET 200 + PATCH succeeds");
    } else {
      fail("11 bob flow", `shared ${shared.status} inShared ${inShared} get ${getRes.status} patch ${patchRes.status} body ${JSON.stringify(patched)}`);
    }
  }

  // Step 12: Login as carol -> GET doc -> 403 or 404 (no content)
  {
    cookies.clear();
    await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "carol" }),
    });
    const me = await json(await request("/api/auth/me"));
    carolId = me.id;
    const res = await request(`/api/documents/${shareTarget}`);
    const body = await json(res);
    if (res.status === 403 || res.status === 404) {
      pass("12 carol GET doc -> 403/404 no content");
    } else {
      fail("12 carol GET doc", `status ${res.status} body ${JSON.stringify(body)}`);
    }
  }

  // Step 13: DELETE /api/documents/[id]/share/[bobId] as alice -> 200; bob GET -> 403/404
  {
    cookies.clear();
    await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "alice" }),
    });
    const delRes = await request(`/api/documents/${shareTarget}/share/${bobId}`, { method: "DELETE" });
    await json(delRes);

    cookies.clear();
    await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "bob" }),
    });
    const bobGet = await request(`/api/documents/${shareTarget}`);
    await json(bobGet);

    if (delRes.status === 200 && (bobGet.status === 403 || bobGet.status === 404)) {
      pass("13 unshare as alice -> 200; bob GET -> 403/404");
    } else {
      fail("13 unshare flow", `del ${delRes.status} bobGet ${bobGet.status}`);
    }
  }

  // Step 14: Cleanup created E2E docs
  {
    cookies.clear();
    await request("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "alice" }),
    });
    let cleaned = 0;
    for (const id of createdDocs) {
      const res = await request(`/api/documents/${id}`, { method: "DELETE" });
      if (res.status === 200) cleaned++;
    }
    if (cleaned === createdDocs.length) pass("14 cleanup created E2E docs");
    else fail("14 cleanup", `cleaned ${cleaned}/${createdDocs.length}`);
  }

  console.log(`\n${passes} passed, ${failures} failed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("UNCAUGHT ERROR:", err);
  process.exit(1);
});
