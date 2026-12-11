import { workspacePresenceSchema } from "@/shared/workspace";
import { createServiceContext } from "@/services/context";
import { setWorkspacePresence } from "@/services/workspace-suggestions";
import { noContent, readJson, userRoute } from "@/server/http/route";
export const POST = userRoute(async ({ user, req }) => {
  const input = await readJson(req, workspacePresenceSchema);
  await setWorkspacePresence(await createServiceContext(user), input);
  return noContent();
});
