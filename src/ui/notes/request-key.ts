/** One key per logical creation. A retry keeps it; a confirmed save or queued capture releases it. */
export class EntryRequestKey {
  private current: string | null = null;

  get() {
    this.current ??= crypto.randomUUID();
    return this.current;
  }

  release() {
    this.current = null;
  }
}
