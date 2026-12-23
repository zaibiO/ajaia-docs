import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const value = process.env.DATABASE_URL!;

// Sanitized parse
let parsed: { protocol: string; usernameNonEmpty: boolean; hostname: string; pathname: string; queryKeys: string[] } | null = null;
let parseError: string | null = null;

try {
  const u = new URL(value);
  parsed = {
    protocol: u.protocol,
    usernameNonEmpty: u.username.length > 0,
    hostname: u.hostname,
    pathname: u.pathname,
    queryKeys: Array.from(u.searchParams.keys()),
  };
} catch (e) {
  parseError = e instanceof Error ? e.message : String(e);
}

console.log("=== DATABASE_URL sanitized parse ===");
console.log("exists:", !!value);
console.log("startsWith postgresql://:", value.startsWith("postgresql://"));
console.log("contains channel_binding:", value.includes("channel_binding"));
console.log("contains quotes/spaces/CR/LF/trailing semicolon:", /["\s\r\n;]/.test(value) || value.endsWith(";"));
if (parseError) {
  console.log("new URL error:", parseError);
} else if (parsed) {
  console.log("protocol:", parsed.protocol);
  console.log("usernameNonEmpty:", parsed.usernameNonEmpty);
  console.log("hostname:", parsed.hostname);
  console.log("pathname:", parsed.pathname);
  console.log("queryKeys:", parsed.queryKeys);
}

// Masked URL for display
const masked = value.replace(/:([^:@]+)@/, ":***@");
console.log("masked URL:", masked);

console.log("\n=== neon() connection test ===");
try {
  import("@neondatabase/serverless").then(async ({ neon }) => {
    const sql = neon(process.env.DATABASE_URL!);
    const r = await sql`select 1 as ok`;
    console.log("result:", JSON.stringify(r));
  });
} catch (err) {
  console.log("err.message:", (err as Error).message);
  console.log("err.cause?.message:", (err as any)?.cause?.message);
}