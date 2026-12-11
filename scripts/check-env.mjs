/** Preload for local Next checks. Blocks .env reads before Next loads configuration. */
import fs from "node:fs";
import path from "node:path";
const isEnv = (value) => typeof value === "string" && /^\.env(?:\.|$)/.test(path.basename(value));
const missing = () =>
  Object.assign(new Error("Environment file access disabled for fixture checks"), {
    code: "ENOENT",
  });
for (const method of ["readFileSync", "statSync"]) {
  const original = fs[method];
  fs[method] = function (file, ...args) {
    if (isEnv(file)) throw missing();
    return original.call(this, file, ...args);
  };
}
const originalRead = fs.promises.readFile;
fs.promises.readFile = async function (file, ...args) {
  if (isEnv(file)) throw missing();
  return originalRead.call(this, file, ...args);
};
Object.assign(process.env, {
  APP_ENV: "test",
  VERCEL_ENV: "",
  DATABASE_URL: "postgresql://flowzone_test:local_fixture_only@127.0.0.1:55439/flowzone_data_check",
  DATABASE_URL_UNPOOLED:
    "postgresql://flowzone_test:local_fixture_only@127.0.0.1:55439/flowzone_data_check",
  BETTER_AUTH_SECRET: "fixture-only-secret-with-thirty-two-characters",
  BETTER_AUTH_URL: "https://fixture.invalid",
  GOOGLE_CLIENT_ID: "fixture",
  GOOGLE_CLIENT_SECRET: "fixture",
  ALLOWED_EMAILS: "a@fixture.invalid,b@fixture.invalid",
  AI_PROVIDER: "none",
  AI_API_KEY: "",
  ENABLE_TEST_LOGIN: "false",
  NUDGE_TICK_SECRET: "",
  NUDGE_TEST_CLOCK: "false",
  VAPID_PUBLIC_KEY: "",
  VAPID_PRIVATE_KEY: "",
  VAPID_SUBJECT: "",
});
