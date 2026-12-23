import { ok, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { getQuitOverview } from "@/services/quit";

/** GET /api/quit: every plan with its totals, plus the person's choices. */
export const GET = userRoute(async ({ user }) =>
  ok(await getQuitOverview(await createServiceContext(user))),
);
