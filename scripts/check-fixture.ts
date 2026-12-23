/** A throwaway database on the disposable localhost Postgres, and an environment with no secrets. */
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { Client } from "pg";

export const MIGRATIONS = readdirSync("drizzle")
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => ({ name, text: readFileSync(`drizzle/${name}`, "utf8") }));

/** Call this before importing anything from src/server or src/services: they read the environment. */
export async function openFixtureDatabase() {
  const database = `flowzone_check_${randomUUID().replaceAll("-", "")}`;
  const admin = new Client({
    host: "127.0.0.1",
    port: 55439,
    user: "flowzone_test",
    password: "local_fixture_only",
    database: "flowzone_data_check",
  });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${database}"`);
  await admin.end();
  const url = `postgresql://flowzone_test:local_fixture_only@127.0.0.1:55439/${database}`;
  Object.assign(process.env, {
    NODE_ENV: "test",
    APP_ENV: "test",
    VERCEL_ENV: "",
    DATABASE_URL: url,
    DATABASE_URL_UNPOOLED: url,
    BETTER_AUTH_SECRET: "fixture-only-secret-with-thirty-two-characters",
    BETTER_AUTH_URL: "http://localhost:3000",
    GOOGLE_CLIENT_ID: "fixture",
    GOOGLE_CLIENT_SECRET: "fixture",
    ALLOWED_EMAILS: "a@fixture.invalid,b@fixture.invalid",
    AI_PROVIDER: "none",
    AI_API_KEY: "",
    ENABLE_TEST_LOGIN: "false",
    NUDGE_TICK_SECRET: "fixture-tick-secret-with-thirty-two-characters",
    NUDGE_TEST_CLOCK: "false",
    VAPID_PUBLIC_KEY: "",
    VAPID_PRIVATE_KEY: "",
    VAPID_SUBJECT: "",
  });
  const sql = new Client({ connectionString: url });
  await sql.connect();
  return {
    sql,
    addPeople: () =>
      sql.query(
        `INSERT INTO "user" (id,name,email) VALUES ('fixture-a','A','a@fixture.invalid'),('fixture-b','B','b@fixture.invalid')`,
      ),
    async close() {
      await sql.end();
      const { __flowzonePool: pool } = globalThis as unknown as {
        __flowzonePool?: { end(): Promise<void> };
      };
      await pool?.end();
    },
  };
}
