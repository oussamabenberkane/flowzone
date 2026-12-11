import type { SearchResultView } from "@/shared/views";
import type { SearchAdapter } from "./contracts";

/** Cancels both pending debounce and callbacks, even if a transport ignores AbortSignal. */
export function scheduleSearch({
  query,
  search,
  onLoading,
  onResults,
  onError,
  delay = 250,
}: {
  query: string;
  search: SearchAdapter;
  onLoading: () => void;
  onResults: (results: SearchResultView) => void;
  onError: (error: unknown) => void;
  delay?: number;
}): () => void {
  const controller = new AbortController();
  const timer = setTimeout(async () => {
    if (controller.signal.aborted) return;
    onLoading();
    try {
      const results = await search(query, { signal: controller.signal });
      if (!controller.signal.aborted) onResults(results);
    } catch (error) {
      if (!controller.signal.aborted) onError(error);
    }
  }, delay);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}
