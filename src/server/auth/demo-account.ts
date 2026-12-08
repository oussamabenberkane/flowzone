import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/raw";
import { user } from "@/server/db/schema";
import { env } from "@/server/env";
import { TEST_USER_EMAIL_DOMAIN } from "@/shared/auth";

export async function isDemoAccount(userId: string): Promise<boolean> {
  if (!env.testLoginEnabled || env.isProduction) return false;
  const [account] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return (
    !!account &&
    /^demo-[a-f0-9]{26}$/.test(account.email.split("@")[0]) &&
    account.email.endsWith(`@${TEST_USER_EMAIL_DOMAIN}`)
  );
}
