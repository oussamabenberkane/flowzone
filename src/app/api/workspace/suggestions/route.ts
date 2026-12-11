import { suggestionRequestSchema } from "@/shared/workspace";
import { createServiceContext } from "@/services/context";
import { reserveWorkspaceSuggestion } from "@/services/workspace-suggestions";
import { ok, readJson, userRoute } from "@/server/http/route";
export const POST = userRoute(async ({ user, req }) => {
  const input = await readJson(req, suggestionRequestSchema);
  return ok(await reserveWorkspaceSuggestion(await createServiceContext(user), input));
});
