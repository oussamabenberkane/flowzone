import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "@/server/env";

const AUTHORIZATION_ENDPOINT = "https://auth.openai.com/api/accounts/authorize";
const TOKEN_ENDPOINT = "https://auth.openai.com/api/accounts/oauth/token";
const RESOURCE = "https://api.openai.com/v1";
const SCOPES = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct";
const REQUIRED_SCOPE = "chatgpt.tokens.use.direct";
const APP_ID = "flowzone";
const STORE_VERSION = 1;
const DATA_DIRECTORY = process.env.LOCALAPPDATA
  ? join(process.env.LOCALAPPDATA, "FlowZone")
  : join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "flowzone");
const STORE_PATH = join(DATA_DIRECTORY, "chatgpt-connections.enc");
const jwks = createRemoteJWKSet(new URL("https://auth.openai.com/.well-known/jwks.json"));

interface Connection {
  clientId: string;
  subject: string;
  email: string;
  name: string;
  idToken: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  scopes: string[];
}

interface Store {
  version: 1;
  hostId: string;
  connections: Record<string, Connection>;
}

interface PendingAuthorization {
  userId: string;
  state: string;
  nonce: string;
  verifier: string;
  redirectUri: string;
  clientId: string | null;
  expiresAt: number;
}

const globalState = globalThis as typeof globalThis & {
  __flowzoneChatGPTPending?: Map<string, PendingAuthorization>;
  __flowzoneChatGPTRefreshes?: Map<string, Promise<string>>;
};
const pending = (globalState.__flowzoneChatGPTPending ??= new Map());
const refreshes = (globalState.__flowzoneChatGPTRefreshes ??= new Map());

function encryptionKey(): Buffer {
  return createHash("sha256").update(`${env.authSecret}:${APP_ID}:credential-store`).digest();
}

function localBaseUrl(): URL {
  const url = new URL(env.baseUrl);
  if (!new Set(["localhost", "127.0.0.1", "[::1]"]).has(url.hostname)) {
    throw new Error("ChatGPT plan connections are only available in a local FlowZone instance.");
  }
  return url;
}

function isLocalRuntime(): boolean {
  try {
    localBaseUrl();
    return true;
  } catch {
    return false;
  }
}

async function readStore(): Promise<Store> {
  try {
    const envelope = JSON.parse(await readFile(STORE_PATH, "utf8")) as {
      iv: string;
      tag: string;
      ciphertext: string;
    };
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(envelope.iv, "base64url"));
    decipher.setAuthTag(Buffer.from(envelope.tag, "base64url"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    const store = JSON.parse(plaintext) as Store;
    if (store.version !== STORE_VERSION || typeof store.hostId !== "string" || !store.connections) {
      throw new Error("The local ChatGPT connection store is invalid.");
    }
    return store;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
      return { version: STORE_VERSION, hostId: `urn:uuid:${randomUUID()}`, connections: {} };
    }
    throw new Error("FlowZone could not read its encrypted ChatGPT connection. Reconnect from Settings.");
  }
}

async function writeStore(store: Store): Promise<void> {
  await mkdir(DATA_DIRECTORY, { recursive: true, mode: 0o700 });
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(store), "utf8"), cipher.final()]);
  const envelope = JSON.stringify({
    iv: iv.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
  });
  const tempPath = `${STORE_PATH}.${randomUUID()}.tmp`;
  await writeFile(tempPath, envelope, { mode: 0o600 });
  await rename(tempPath, STORE_PATH);
}

function base64url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

export async function beginChatGPTAuthorization(userId: string): Promise<string> {
  const base = localBaseUrl();
  const store = await readStore();
  await writeStore(store);
  const redirectUri = `http://127.0.0.1:${base.port || "3000"}/api/ai/chatgpt/callback`;
  const state = base64url(randomBytes(32));
  const nonce = base64url(randomBytes(32));
  const verifier = base64url(randomBytes(48));
  const existing = store.connections[userId];
  const params = new URLSearchParams({
    client_id: existing?.clientId ?? "dynamic_agent_client",
    response_type: "code",
    redirect_uri: redirectUri,
    scope: SCOPES,
    resource: RESOURCE,
    state,
    nonce,
    code_challenge_method: "S256",
    code_challenge: base64url(createHash("sha256").update(verifier).digest()),
    ext_agent_host_id: store.hostId,
  });
  if (existing) {
    params.set("id_token_hint", existing.idToken);
    params.set("login_hint", existing.email);
  } else {
    params.set("agent_name_hint", "FlowZone");
  }
  pending.set(state, {
    userId,
    state,
    nonce,
    verifier,
    redirectUri,
    clientId: existing?.clientId ?? null,
    expiresAt: Date.now() + 10 * 60_000,
  });
  for (const [key, value] of pending) if (value.expiresAt < Date.now()) pending.delete(key);
  return `${AUTHORIZATION_ENDPOINT}?${params.toString()}`;
}

function tokenScopes(scope: unknown): string[] {
  return typeof scope === "string" ? scope.split(/\s+/).filter(Boolean) : [];
}

async function exchangeToken(body: URLSearchParams): Promise<{
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in: number;
  scope: string;
}> {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!response.ok) throw new Error("ChatGPT authorization could not be completed. Please try again.");
  const payload = (await response.json()) as Record<string, unknown>;
  if (
    typeof payload.access_token !== "string" ||
    typeof payload.expires_in !== "number"
  ) {
    throw new Error("ChatGPT returned an incomplete authorization. Please try again.");
  }
  return {
    access_token: payload.access_token,
    refresh_token: typeof payload.refresh_token === "string" ? payload.refresh_token : undefined,
    id_token: typeof payload.id_token === "string" ? payload.id_token : undefined,
    expires_in: payload.expires_in,
    scope: typeof payload.scope === "string" ? payload.scope : "",
  };
}

export async function finishChatGPTAuthorization(input: {
  code: string;
  state: string;
  clientId: string | null;
}): Promise<string> {
  const transaction = pending.get(input.state);
  pending.delete(input.state);
  if (!transaction || transaction.expiresAt < Date.now()) {
    throw new Error("This ChatGPT sign-in expired. Start again from FlowZone Settings.");
  }
  const clientId = transaction.clientId ?? input.clientId;
  if (!clientId || (transaction.clientId && input.clientId && transaction.clientId !== input.clientId)) {
    throw new Error("ChatGPT returned an unexpected sign-in. Start again from FlowZone Settings.");
  }
  const tokens = await exchangeToken(
    new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      code: input.code,
      code_verifier: transaction.verifier,
      redirect_uri: transaction.redirectUri,
      resource: RESOURCE,
    }),
  );
  if (!tokens.refresh_token) {
    throw new Error("ChatGPT did not return a refresh token. Please reconnect and approve continued access.");
  }
  const grantedScopes = tokenScopes(tokens.scope);
  if (!grantedScopes.includes(REQUIRED_SCOPE)) {
    throw new Error("ChatGPT plan access wasn't enabled. You can reconnect and approve it at sign-in.");
  }
  if (!tokens.id_token) throw new Error("ChatGPT returned an incomplete authorization. Please try again.");
  const { payload } = await jwtVerify(tokens.id_token, jwks, {
    issuer: "https://auth.openai.com",
    audience: clientId,
    requiredClaims: ["sub", "exp", "iat", "nonce"],
  });
  if (payload.nonce !== transaction.nonce) {
    throw new Error("ChatGPT returned an unexpected authorization. Please try again.");
  }
  if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
    throw new Error("ChatGPT did not return a verified account. Please try again.");
  }
  const store = await readStore();
  store.connections[transaction.userId] = {
    clientId,
    subject: payload.sub,
    email: payload.email,
    name: typeof payload.name === "string" ? payload.name : payload.email,
    idToken: tokens.id_token,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + tokens.expires_in * 1000,
    scopes: grantedScopes,
  };
  await writeStore(store);
  return transaction.userId;
}

export function cancelChatGPTAuthorization(state: string): boolean {
  const transaction = pending.get(state);
  pending.delete(state);
  return Boolean(transaction && transaction.expiresAt >= Date.now());
}

export async function chatGPTConnection(
  userId: string,
): Promise<{ supported: boolean; connected: boolean; email?: string }> {
  if (!isLocalRuntime()) return { supported: false, connected: false };
  const store = await readStore();
  const connection = store.connections[userId];
  return connection
    ? { supported: true, connected: true, email: connection.email }
    : { supported: true, connected: false };
}

export async function disconnectChatGPT(userId: string): Promise<void> {
  const store = await readStore();
  delete store.connections[userId];
  await writeStore(store);
}

export async function chatGPTAccessToken(userId: string): Promise<string | null> {
  localBaseUrl();
  const store = await readStore();
  let connection = store.connections[userId];
  if (!connection) return null;
  if (connection.expiresAt > Date.now() + 60_000) return connection.accessToken;
  const active = refreshes.get(userId);
  if (active) return active;
  const refresh = (async () => {
    const response = await exchangeToken(
      new URLSearchParams({
        grant_type: "refresh_token",
        client_id: connection!.clientId,
        refresh_token: connection!.refreshToken,
        resource: RESOURCE,
      }),
    );
    const scopes = tokenScopes(response.scope) || connection!.scopes;
    connection = {
      ...connection!,
      accessToken: response.access_token,
      refreshToken: response.refresh_token ?? connection!.refreshToken,
      expiresAt: Date.now() + response.expires_in * 1000,
      scopes: scopes.length ? scopes : connection!.scopes,
      idToken: response.id_token || connection!.idToken,
    };
    const nextStore = await readStore();
    nextStore.connections[userId] = connection;
    await writeStore(nextStore);
    return connection.accessToken;
  })().finally(() => refreshes.delete(userId));
  refreshes.set(userId, refresh);
  return refresh;
}

