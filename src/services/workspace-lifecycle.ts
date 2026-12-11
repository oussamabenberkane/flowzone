import "server-only";
import type { LifecycleHandler } from "./lifecycle/registry";
import { WORKSPACE_TABLES } from "./workspace";

export const workspaceLifecycleHandler: LifecycleHandler = {
  id: "workspace.v1",
  title: "Workspace preferences, habitat credits and optional focus history",
  async exportFiles(ctx) {
    return Promise.all(
      Object.entries(WORKSPACE_TABLES).map(async ([name, table]) => ({
        path: `workspace/${name}.json`,
        content: JSON.stringify(await ctx.scope.list(table), null, 2),
      })),
    );
  },
  async deleteData(ctx) {
    for (const table of Object.values(WORKSPACE_TABLES)) await ctx.scope.removeAll(table);
  },
};
