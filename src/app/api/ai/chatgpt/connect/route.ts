import { userRoute } from "@/server/http/route";
import { beginChatGPTAuthorization } from "@/server/ai/chatgpt-connection";

/** Starts the local ChatGPT plan authorization in this browser. */
export const GET = userRoute(async ({ user }) => {
  const authorizationUrl = await beginChatGPTAuthorization(user.userId);
  return Response.redirect(authorizationUrl, 302);
});
