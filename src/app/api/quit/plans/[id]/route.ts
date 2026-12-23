import { uuidParam } from "@/server/http/params";
import { noContent, ok, readJson, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { deleteQuitPlan, getQuitPlan, updateQuitPlan } from "@/services/quit";
import { updateQuitPlanSchema } from "@/shared/quit";

export const GET = userRoute<{ id: string }>(async ({ user, params }) =>
  ok(await getQuitPlan(await createServiceContext(user), uuidParam(params.id))),
);

export const PATCH = userRoute<{ id: string }>(async ({ req, user, params }) => {
  const body = await readJson(req, updateQuitPlanSchema);
  return ok(await updateQuitPlan(await createServiceContext(user), uuidParam(params.id), body));
});

export const DELETE = userRoute<{ id: string }>(async ({ user, params }) => {
  await deleteQuitPlan(await createServiceContext(user), uuidParam(params.id));
  return noContent();
});
