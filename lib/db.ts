import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const rawUrl = process.env.DATABASE_URL!;
const cleanUrl = rawUrl
  .trim()
  .replace(/[?&]channel_binding=[^&]*/g, "")
  .replace(/\?$/, "");
export const sql = neon(cleanUrl);
export const db = drizzle(sql, { schema });
export { schema };