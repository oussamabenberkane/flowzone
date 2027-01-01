import type {
  CreateQuitPlanInput,
  QuitCheckInInput,
  QuitCheckInResult,
  QuitMomentInput,
  QuitMomentPatch,
  QuitMomentView,
  QuitOverviewView,
  QuitPlanDetailView,
  QuitPlanView,
  QuitSettingsView,
  UpdateQuitPlanInput,
  UpdateQuitSettingsInput,
} from "@/shared/quit";
import { api } from "@/ui/api/client";
import { invalidate, setQueryData, useQuery } from "@/ui/data/query";

const OVERVIEW = "quit:overview";
const planKey = (id: string) => `quit:plan:${id}`;

export const useQuitOverview = () =>
  useQuery(OVERVIEW, () => api.get<QuitOverviewView>("/api/quit"));
export const useQuitPlan = (id: string) =>
  useQuery(planKey(id), () => api.get<QuitPlanDetailView>(`/api/quit/plans/${id}`));

/** Totals, river finds and XP can all move after a change here. */
const refresh = () => invalidate("quit:", "workspace-insights");

async function then<T>(work: Promise<T>): Promise<T> {
  const result = await work;
  await refresh();
  return result;
}

export const createPlan = (body: CreateQuitPlanInput) =>
  then(api.post<QuitPlanView>("/api/quit/plans", body));
export const updatePlan = (id: string, body: UpdateQuitPlanInput) =>
  then(api.patch<QuitPlanView>(`/api/quit/plans/${id}`, body));
export const deletePlan = (id: string) => then(api.delete(`/api/quit/plans/${id}`));
export const checkIn = (id: string, body: QuitCheckInInput) =>
  api.post<QuitCheckInResult>(`/api/quit/plans/${id}/days`, body);
export const addMoment = (id: string, body: QuitMomentInput) =>
  then(
    api.post<{ moment: QuitMomentView; plan: QuitPlanView }>(`/api/quit/plans/${id}/moments`, body),
  );
export const updateMoment = (id: string, body: QuitMomentPatch) =>
  then(api.patch<QuitMomentView>(`/api/quit/moments/${id}`, body));
export const deleteMoment = (id: string) => then(api.delete(`/api/quit/moments/${id}`));
export async function saveQuitSettings(body: UpdateQuitSettingsInput) {
  const settings = await api.patch<QuitSettingsView>("/api/quit/settings", body);
  setQueryData<QuitOverviewView | undefined>(OVERVIEW, (view) => view && { ...view, settings });
}
export { refresh as refreshQuit };
