import { userRoute } from "@/server/http/route";
import {
  chatGPTConnection,
  disconnectChatGPT,
} from "@/server/ai/chatgpt-connection";

/** The connected account's display state. Credentials are never returned. */
export const GET = userRoute(async ({ user }) =>
  Response.json(await chatGPTConnection(user.userId), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);

/** Removes this FlowZone user's locally stored ChatGPT credentials. */
export const DELETE = userRoute(async ({ user }) => {
  await disconnectChatGPT(user.userId);
  return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
});
