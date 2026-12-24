import { publicRoute } from "@/server/http/route";
import { env } from "@/server/env";
import {
  cancelChatGPTAuthorization,
  finishChatGPTAuthorization,
} from "@/server/ai/chatgpt-connection";

/** OpenAI's loopback callback; the one-time state binds it to the signed-in FlowZone user. */
export const GET = publicRoute(async ({ req }) => {
  if (req.nextUrl.hostname !== "127.0.0.1") {
    return Response.redirect(new URL("/settings?chatgpt=error#chatgpt-title", env.baseUrl));
  }
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const code = req.nextUrl.searchParams.get("code");
  const clientId = req.nextUrl.searchParams.get("client_id");
  const oauthError = req.nextUrl.searchParams.get("error");

  if (oauthError) {
    const validAttempt = cancelChatGPTAuthorization(state);
    return Response.redirect(
      new URL(
        `/settings?chatgpt=${validAttempt ? "cancelled" : "error"}#chatgpt-title`,
        env.baseUrl,
      ),
    );
  }
  if (!code || !state) {
    return Response.redirect(new URL("/settings?chatgpt=error#chatgpt-title", env.baseUrl));
  }

  try {
    await finishChatGPTAuthorization({ code, state, clientId });
    return Response.redirect(new URL("/settings?chatgpt=connected#chatgpt-title", env.baseUrl));
  } catch {
    return Response.redirect(new URL("/settings?chatgpt=error#chatgpt-title", env.baseUrl));
  }
});
