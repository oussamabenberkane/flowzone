import { uuidParam } from "@/server/http/params";
import { noContent, ok, readJson, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { deleteQuitMoment, updateQuitMoment } from "@/services/quit";
import { quitMomentPatchSchema } from "@/shared/quit";

export const PATCH = userRoute<{ id: string }>(async ({ req, user, params }) => {
  const body = await readJson(req, quitMomentPatchSchema);
  return ok(await updateQuitMoment(await createServiceContext(user), uuidParam(params.id), body));
});

export const DELETE = userRoute<{ id: string }>(async ({ user, params }) => {
  await deleteQuitMoment(await createServiceContext(user), uuidParam(params.id));
  return noContent();
});
