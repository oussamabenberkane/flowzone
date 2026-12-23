import "server-only";
import { asc } from "drizzle-orm";
import { quitDays, quitMoments, quitPlans, quitSettings } from "@/server/db/schema";
import type { LifecycleHandler } from "./lifecycle/registry";

const TABLES = {
  // Days and moments point at a plan, so they are listed (and deleted) first.
  days: quitDays,
  moments: quitMoments,
  plans: quitPlans,
  settings: quitSettings,
};

/** Export and deletion for quitting support. Contract: docs/contracts/quitting.md. */
export const quitLifecycleHandler: LifecycleHandler = {
  id: "quitting",
  title: "Quitting support: plans, days, urges and slips, and your choices",
  async exportFiles(ctx) {
    return Promise.all(
      Object.entries(TABLES).map(async ([name, table]) => ({
        path: `quitting/${name}.json`,
        content: `${JSON.stringify(
          (await ctx.scope.list(table, { orderBy: asc(table.createdAt) })).map(
            ({ userId: _owner, clientRequestId: _request, ...row }) => row,
          ),
          null,
          2,
        )}\n`,
      })),
    );
  },
  async deleteData(ctx) {
    for (const table of Object.values(TABLES)) await ctx.scope.removeAll(table);
  },
};
