import { ok, readJson, userRoute } from "@/server/http/route";
import { tidyBody } from "@/shared/ai-schemas";
import { createServiceContext } from "@/services/context";
import { tidyText } from "@/services/ai/features";

/** Tidies one text the person wrote. Saves nothing: the box it came from shows the result. */
export const POST = userRoute(async ({ req, user }) => {
  const body = await readJson(req, tidyBody);
  const ctx = await createServiceContext(user);
  return ok(await tidyText(ctx, body.text));
});
