import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const rawUrl = process.env.DATABASE_URL!;
const cleanUrl = rawUrl
  .trim()
  .replace(/[?&]channel_binding=[^&]*/g, "")
  .replace(/\?$/, "");

export default {
  schema: "./lib/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: cleanUrl,
  },
};