import { focusStartSchema } from "@/shared/workspace";
import { createServiceContext } from "@/services/context";
import { startFocus, deleteFocusHistory } from "@/services/workspace";
import { ok, noContent, readJson, userRoute } from "@/server/http/route";
export const POST = userRoute(async ({ user, req }) => {
  const input = await readJson(req, focusStartSchema);
  return ok(await startFocus(await createServiceContext(user), input.sessionId, input.taskId));
});
export const DELETE = userRoute(async ({ user }) => {
  await deleteFocusHistory(await createServiceContext(user));
  return noContent();
});
