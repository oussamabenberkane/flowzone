import { ok, readJson, userRoute } from "@/server/http/route";
import { createServiceContext } from "@/services/context";
import { updateQuitSettings } from "@/services/quit";
import { quitSettingsSchema } from "@/shared/quit";

export const PATCH = userRoute(async ({ req, user }) => {
  const body = await readJson(req, quitSettingsSchema);
  return ok(await updateQuitSettings(await createServiceContext(user), body));
});
