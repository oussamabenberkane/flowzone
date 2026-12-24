import { userRoute } from "@/server/http/route";
import { env } from "@/server/env";
import { beginChatGPTAuthorization } from "@/server/ai/chatgpt-connection";

/** Starts the local ChatGPT plan authorization in this browser. */
export const GET = userRoute(async ({ user }) => {
  try {
    const authorizationUrl = await beginChatGPTAuthorization(user.userId);
    return Response.redirect(authorizationUrl, 302);
  } catch {
    return Response.redirect(new URL("/settings?chatgpt=error#chatgpt-title", env.baseUrl));
  }
});
