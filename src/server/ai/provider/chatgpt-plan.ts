import "server-only";

import { logWarn } from "@/server/log";
import { chatGPTAccessToken } from "@/server/ai/chatgpt-connection";
import {
  AiProviderError,
  type ChatProvider,
  type ProviderEvent,
  type ProviderRequest,
  type ToolCall,
} from "./types";
import { newToolCallId } from "./openai-compatible";

const MODEL_CACHE_MS = 60 * 60 * 1000;
const modelCache = new Map<string, { slug: string; expiresAt: number }>();

async function availableModel(userId: string, token: string): Promise<string> {
  const cached = modelCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) return cached.slug;
  const response = await fetch("https://api.openai.com/v1/models", {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) throw new AiProviderError("unavailable");
  const payload = (await response.json()) as {
    models?: { slug?: string; visibility?: string }[];
  };
  const firstAvailable = payload.models?.find(
    (model) => model.visibility === "list" && typeof model.slug === "string",
  )?.slug;
  if (!firstAvailable) throw new AiProviderError("unavailable");
  modelCache.set(userId, { slug: firstAvailable, expiresAt: Date.now() + MODEL_CACHE_MS });
  return firstAvailable;
}

function responseInput(request: ProviderRequest): {
  instructions: string;
  input: Record<string, unknown>[];
} {
  const instructions = request.messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");
  const input: Record<string, unknown>[] = [];
  for (const message of request.messages) {
    if (message.role === "system") continue;
    if (message.role === "tool") {
      input.push({
        type: "function_call_output",
        call_id: message.toolCallId,
        output: message.content,
      });
    } else if (message.role === "assistant" && message.toolCalls?.length) {
      for (const call of message.toolCalls) {
        input.push({
          type: "function_call",
          call_id: call.id,
          name: call.name,
          arguments: call.arguments,
        });
      }
      if (message.content) {
        input.push({
          role: "assistant",
          content: [{ type: "output_text", text: message.content }],
        });
      }
    } else {
      input.push({
        role: message.role,
        content: [
          {
            type: message.role === "assistant" ? "output_text" : "input_text",
            text: message.content ?? "",
          },
        ],
      });
    }
  }
  return { instructions, input };
}

async function* readResponseEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<ProviderEvent, void, void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;
  let incomplete = false;
  let finishReason: "stop" | "tool_calls" | "length" | "other" = "other";
  const calls: ToolCall[] = [];

  const handleLine = function* (line: string): Generator<ProviderEvent, void, void> {
    if (!line.startsWith("data:")) return;
    const raw = line.slice(5).trim();
    if (!raw || raw === "[DONE]") return;
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      throw new AiProviderError("invalid_response");
    }
    if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
      yield { type: "text", text: event.delta };
    } else if (event.type === "response.output_item.done") {
      const item = event.item as Record<string, unknown> | undefined;
      if (item?.type === "function_call") {
        const name = item.name;
        if (typeof name !== "string") throw new AiProviderError("invalid_response");
        calls.push({
          id: typeof item.call_id === "string" ? item.call_id : newToolCallId(),
          name,
          arguments: typeof item.arguments === "string" ? item.arguments : "{}",
        });
      }
    } else if (event.type === "response.completed") {
      completed = true;
      finishReason = calls.length ? "tool_calls" : "stop";
      const response = event.response as {
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      if (response?.usage) {
        yield {
          type: "usage",
          inputTokens: response.usage.input_tokens ?? 0,
          outputTokens: response.usage.output_tokens ?? 0,
        };
      }
    } else if (event.type === "response.incomplete") {
      incomplete = true;
      finishReason = "length";
    } else if (event.type === "response.failed" || event.type === "error") {
      throw new AiProviderError("unavailable");
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) yield* handleLine(line.trim());
    }
    buffer += decoder.decode();
    if (buffer.trim()) yield* handleLine(buffer.trim());
  } finally {
    reader.releaseLock();
  }

  if (!completed && !incomplete) throw new AiProviderError("invalid_response");
  for (const call of calls) yield { type: "tool_call", call };
  yield { type: "finish", reason: finishReason };
}

export function chatGPTPlanProvider(userId: string): ChatProvider {
  return {
    name: "ChatGPT",
    async *stream(request: ProviderRequest) {
      const token = await chatGPTAccessToken(userId);
      if (!token) throw new AiProviderError("unavailable");
      const model = await availableModel(userId, token);
      const { instructions, input } = responseInput(request);
      const body: Record<string, unknown> = {
        model,
        input,
        instructions,
        store: false,
        stream: true,
      };
      if (request.tools?.length) {
        body.tools = request.tools.map((tool) => ({
          type: "function",
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
          strict: false,
        }));
        if (request.requireTool) body.tool_choice = "required";
      }
      if (request.json) body.text = { format: { type: "json_object" } };

      let response: Response;
      try {
        response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify(body),
          cache: "no-store",
          signal: request.signal
            ? AbortSignal.any([AbortSignal.timeout(60_000), request.signal])
            : AbortSignal.timeout(60_000),
        });
      } catch {
        logWarn("ai.chatgpt.unavailable");
        throw new AiProviderError("unavailable");
      }
      if (!response.ok || !response.body) {
        const kind = response.status === 429 ? "rate_limited" : "unavailable";
        logWarn(`ai.chatgpt.${kind}`);
        await response.body?.cancel().catch(() => undefined);
        throw new AiProviderError(kind);
      }
      yield* readResponseEvents(response.body);
    },
  };
}

export const CHATGPT_PLAN_MODEL = "your available ChatGPT model";
