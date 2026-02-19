import type { OperationRun } from "../types";

export class HistoryStore {
  private runs: OperationRun[] = [];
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

  add(run: OperationRun): void {
    this.runs.unshift(run);

    if (this.runs.length > this.limit) {
      this.runs = this.runs.slice(0, this.limit);
    }
  }

  getRuns(): readonly OperationRun[] {
    return [...this.runs];
  }

  clear(): void {
    this.runs = [];
  }
}
