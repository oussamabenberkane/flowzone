import { workspacePreferencesSchema } from "@/shared/workspace";
import { createServiceContext } from "@/services/context";
import { getWorkspacePreferences, saveWorkspacePreferences } from "@/services/workspace";
import { ok, readJson, userRoute } from "@/server/http/route";
export const GET = userRoute(async ({ user }) =>
  ok(await getWorkspacePreferences(await createServiceContext(user))),
);
export const PUT = userRoute(async ({ user, req }) => {
  const input = await readJson(req, workspacePreferencesSchema);
  return ok(await saveWorkspacePreferences(await createServiceContext(user), input));
});
