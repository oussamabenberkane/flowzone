import { FOCUS_CREDIT_MS, type FocusPulse, type FocusSummaryView } from "@/shared/workspace";

export interface FocusTransport {
  start: (id: string, taskId: string) => Promise<FocusSummaryView>;
  pulse: (id: string, pulse: FocusPulse) => Promise<FocusSummaryView>;
}
/** One serial stream. Retry the exact sequence once; never reconstruct lost intervals. */
export class FocusRecorder {
  private queue: Promise<void> = Promise.resolve();
  private sequence = 0;
  private sentElapsed = 0;
  private started = false;
  private failed = false;
  private blocksSeen = 0;
  constructor(
    readonly id: string,
    readonly taskId: string,
    private transport: FocusTransport,
    private onError: () => void,
    private onProgress?: () => void,
  ) {}
  send(action: FocusPulse["action"], elapsed: number, visible: boolean) {
    const delta = Math.max(0, Math.floor(elapsed - this.sentElapsed));
    this.sentElapsed = elapsed;
    this.queue = this.queue.then(async () => {
      if (this.failed) return;
      try {
        if (!this.started) {
          if (action !== "resume") return;
          const result = await this.transport.start(this.id, this.taskId);
          this.sequence = result.sequence;
          this.started = true;
          return;
        }
        const pulse: FocusPulse = {
          sequence: this.sequence + 1,
          action,
          visible,
          activeElapsedMs: action === "resume" || delta > 30_000 ? 0 : delta,
        };
        let result: FocusSummaryView;
        try {
          result = await this.transport.pulse(this.id, pulse);
        } catch {
          result = await this.transport.pulse(this.id, pulse);
        }
        this.sequence = result.sequence;
        const blocks = Math.floor(result.activeElapsedMs / FOCUS_CREDIT_MS);
        if (blocks > this.blocksSeen) {
          this.blocksSeen = blocks;
          this.onProgress?.();
        }
        if (action === "pulse" && result.state !== "active") throw new Error("Recording paused");
      } catch {
        this.failed = true;
        this.onError();
      }
    });
    return this.queue;
  }
}
