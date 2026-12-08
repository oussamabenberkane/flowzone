import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/raw";
import { user } from "@/server/db/schema";

export async function isDemoAccount(userId: string): Promise<boolean> {
  const [account] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return !!account && /^demo-[a-f0-9]{32}@demo\.flowzone\.invalid$/.test(account.email);
}
