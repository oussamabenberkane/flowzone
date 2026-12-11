import { z } from "zod";
import { focusPulseSchema } from "@/shared/workspace";
import { createServiceContext } from "@/services/context";
import { pulseFocus } from "@/services/workspace";
import { ok, readJson, userRoute } from "@/server/http/route";
export const POST = userRoute<{ id: string }>(async ({ user, req, params }) => {
  const sessionId = z.uuid().parse(params.id);
  const input = await readJson(req, focusPulseSchema);
  return ok(await pulseFocus(await createServiceContext(user), sessionId, input));
});
