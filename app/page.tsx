import { cookies } from "next/headers";
import { NEON_AUTH_SESSION_COOKIE_NAME } from "@neon/auth/server";
import Dashboard from "./dashboard";
import { localDate } from "../lib/life";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ share?: string }>;
}) {
  const hasSession = (await cookies()).has(NEON_AUTH_SESSION_COOKIE_NAME);
  const shared = Boolean((await searchParams).share);
  return (
    <Dashboard
      initialDate={localDate()}
      hour={new Date().getHours()}
      hasSession={hasSession}
      shared={shared}
    />
  );
}
