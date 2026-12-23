import { uuidParam } from "@/server/http/params";
import { ok, readJson, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { checkInQuitDay } from "@/services/quit";
import { quitCheckInSchema } from "@/shared/quit";

/** POST: answers for one finished day. Repeating it changes nothing. */
export const POST = userRoute<{ id: string }>(async ({ req, user, params }) => {
  const body = await readJson(req, quitCheckInSchema);
  return ok(await checkInQuitDay(await createServiceContext(user), uuidParam(params.id), body));
});
