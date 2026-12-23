import { createdJson, ok, readJson, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { createQuitPlan } from "@/services/quit";
import { createQuitPlanSchema } from "@/shared/quit";

export const POST = userRoute(async ({ req, user }) => {
  const body = await readJson(req, createQuitPlanSchema);
  const { plan, created } = await createQuitPlan(await createServiceContext(user), body);
  return created ? createdJson(plan) : ok(plan);
});
