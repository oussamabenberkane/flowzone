import { createServiceContext } from "@/services/context";
import { getWorkspaceInsights } from "@/services/workspace";
import { ok, userRoute } from "@/server/http/route";
export const GET = userRoute(async ({ user }) =>
  ok(await getWorkspaceInsights(await createServiceContext(user))),
);
