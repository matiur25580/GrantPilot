import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/grantpilot"),
  JWT_ACCESS_SECRET: z.string().min(32).default("grantpilot-development-only-secret-change-before-production"),
  JWT_ISSUER: z.string().min(1).default("grantpilot-api"),
  JWT_AUDIENCE: z.string().min(1).default("grantpilot-web")
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}
if(parsed.data.NODE_ENV==="production"&&parsed.data.JWT_ACCESS_SECRET==="grantpilot-development-only-secret-change-before-production")throw new Error("JWT_ACCESS_SECRET must be configured in production");
export const env = parsed.data;
