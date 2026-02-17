import { SETTINGS_DEFAULTS } from "../constants";
import type { OperationRun } from "../types";

export class HistoryStore {
  private runs: OperationRun[] = [];

  add(run: OperationRun): void {
    this.runs.unshift(run);

    if (this.runs.length > SETTINGS_DEFAULTS.HISTORY_LIMIT) {
      this.runs = this.runs.slice(0, SETTINGS_DEFAULTS.HISTORY_LIMIT);
    }
  }

  getRuns(): readonly OperationRun[] {
    return [...this.runs];
  }

  clear(): void {
    this.runs = [];
  }
}
