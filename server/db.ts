import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function connect() {
  const connection = new URL(process.env.DATABASE_URL!);
  if (connection.searchParams.get("sslmode") === "require")
    connection.searchParams.set("sslmode", "verify-full");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: connection.href, max: 5 }),
  });
}
const globalDb = globalThis as typeof globalThis & { hiyoriDb?: PrismaClient };
export const db = (globalDb.hiyoriDb ??= connect());
