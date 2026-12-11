/** Local-only monotonic arithmetic. No interaction content or wall-clock attention inference. */
export const IDLE_MS = 300_000;
export type ClockState = "off" | "running" | "paused" | "needs-resume" | "ended";
export class SessionClock {
  state: ClockState = "off";
  elapsed = 0;
  private anchor = 0;
  private interaction = 0;
  constructor(readonly duration: number) {}
  touch(now: number) {
    this.tick(now);
    this.interaction = now;
  }
  reset() {
    this.state = "off";
    this.elapsed = 0;
    this.anchor = 0;
    this.interaction = 0;
  }
  resume(now: number) {
    if (this.state === "ended") return;
    this.anchor = now;
    this.interaction = now;
    this.state = "running";
  }
  tick(now: number) {
    if (this.state !== "running") return;
    const until = Math.min(now, this.interaction + IDLE_MS);
    this.elapsed = Math.min(this.duration, this.elapsed + Math.max(0, until - this.anchor));
    this.anchor = now;
    if (this.elapsed >= this.duration) this.state = "ended";
    else if (now >= this.interaction + IDLE_MS) this.state = "needs-resume";
  }
  pause(now: number, needsResume = false) {
    this.tick(now);
    if (this.state === "running") this.state = needsResume ? "needs-resume" : "paused";
  }
  end(now: number) {
    this.tick(now);
    this.state = "ended";
  }
}
