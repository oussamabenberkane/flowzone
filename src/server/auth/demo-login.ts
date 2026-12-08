import "server-only";
import { randomUUID, timingSafeEqual } from "node:crypto";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { env } from "@/server/env";
import { createServiceContext } from "@/services/context";
import { populateDemoAccount } from "@/services/demo-account";
import { mintUserContext } from "./user-context";

export const demoLogin = () =>
  ({
    id: "demo-login",
    endpoints: {
      demoLogin: createAuthEndpoint(
        "/demo-login",
        { method: "POST", body: undefined, requireHeaders: true },
        async (ctx) => {
          if (!env.demoAccountEnabled) {
            throw APIError.from("NOT_FOUND", { code: "not_found", message: "Not found" });
          }
          if (env.demoAccountSecret) {
            const supplied = new Headers(ctx.headers).get("x-flowzone-demo-secret");
            if (!supplied || !constantTimeEqual(supplied, env.demoAccountSecret)) {
              throw APIError.from("NOT_FOUND", { code: "not_found", message: "Not found" });
            }
          }

          const id = randomUUID();
          const email = `demo-${randomUUID().replaceAll("-", "")}@demo.flowzone.invalid`;
          const user = await ctx.context.internalAdapter.createUser(
            { id, email, name: "Alex - Demo account", emailVerified: true },
            { method: "demo-login" },
          );
          if (!user) {
            throw APIError.from("INTERNAL_SERVER_ERROR", {
              code: "demo_login_failed",
              message: "Could not create the demo account",
            });
          }
          await populateDemoAccount(await createServiceContext(mintUserContext(user)));
          const session = await ctx.context.internalAdapter.createSession(user.id);
          if (!session) {
            throw APIError.from("INTERNAL_SERVER_ERROR", {
              code: "demo_login_failed",
              message: "Could not create a session",
            });
          }
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ user: { id: user.id, email: user.email, name: user.name } });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;

function constantTimeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
