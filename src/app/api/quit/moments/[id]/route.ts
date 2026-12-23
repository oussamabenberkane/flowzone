import { uuidParam } from "@/server/http/params";
import { noContent, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { deleteQuitMoment } from "@/services/quit";

export const DELETE = userRoute<{ id: string }>(async ({ user, params }) => {
  await deleteQuitMoment(await createServiceContext(user), uuidParam(params.id));
  return noContent();
});
