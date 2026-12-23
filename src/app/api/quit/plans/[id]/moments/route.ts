import { uuidParam } from "@/server/http/params";
import { createdJson, ok, readJson, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { addQuitMoment } from "@/services/quit";
import { quitMomentSchema } from "@/shared/quit";

/** POST: an urge, a slip, or something added to the tally. */
export const POST = userRoute<{ id: string }>(async ({ req, user, params }) => {
  const body = await readJson(req, quitMomentSchema);
  const ctx = await createServiceContext(user);
  const { moment, plan, created } = await addQuitMoment(ctx, uuidParam(params.id), body);
  return created ? createdJson({ moment, plan }) : ok({ moment, plan });
});
