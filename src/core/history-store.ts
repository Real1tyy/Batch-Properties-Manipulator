import type { HistoryRun } from "../types";

export class HistoryStore {
  private runs: HistoryRun[] = [];
  private limit: number;

  constructor(limit: number) {
    this.limit = limit;
  }

  setLimit(limit: number): void {
    this.limit = limit;

    if (this.runs.length > this.limit) {
      this.runs = this.runs.slice(0, this.limit);
    }
  }

  add(run: HistoryRun): void {
    this.runs.unshift(run);

    if (this.runs.length > this.limit) {
      this.runs = this.runs.slice(0, this.limit);
    }
  }

  getRuns(): readonly HistoryRun[] {
    return [...this.runs];
  }

  markUndone(id: string): void {
    const run = this.runs.find((r) => r.id === id);
    if (run) {
      run.undone = true;
    }
  }

  markRedone(id: string): void {
    const run = this.runs.find((r) => r.id === id);
    if (run) {
      run.undone = false;
    }
  }

  clear(): void {
    this.runs = [];
  }
}
