import { Notice } from "obsidian";
import type { MinimizedBatchModalState } from "../types";

export type RestoreModalCallback = (state: MinimizedBatchModalState) => void;

class MinimizedBatchModalManagerClass {
  private static readonly MAX_HISTORY = 50;

  private state: MinimizedBatchModalState | null = null;
  private history: MinimizedBatchModalState[] = [];
  private historyIndex = -1;
  private restoreCallback: RestoreModalCallback | null = null;

  registerRestoreCallback(callback: RestoreModalCallback): void {
    this.restoreCallback = callback;
  }

  saveState(state: MinimizedBatchModalState): void {
    this.state = state;
  }

  getState(): MinimizedBatchModalState | null {
    return this.state;
  }

  hasMinimizedModal(): boolean {
    return this.state !== null;
  }

  clear(): void {
    this.state = null;
    this.clearHistory();
  }

  commitState(state: MinimizedBatchModalState): void {
    const clone = structuredClone(state);

    // Dedup: skip if identical to current position
    if (
      this.historyIndex >= 0 &&
      JSON.stringify(this.history[this.historyIndex]) === JSON.stringify(clone)
    ) {
      return;
    }

    // Truncate any redo states beyond current position
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(clone);

    if (this.history.length > MinimizedBatchModalManagerClass.MAX_HISTORY) {
      this.history.shift();
    } else {
      this.historyIndex++;
    }
  }

  undo(): MinimizedBatchModalState | null {
    if (this.historyIndex <= 0) return null;
    this.historyIndex--;
    return structuredClone(this.history[this.historyIndex]);
  }

  redo(): MinimizedBatchModalState | null {
    if (this.historyIndex >= this.history.length - 1) return null;
    this.historyIndex++;
    return structuredClone(this.history[this.historyIndex]);
  }

  canUndo(): boolean {
    return this.historyIndex > 0;
  }

  canRedo(): boolean {
    return this.historyIndex < this.history.length - 1;
  }

  clearHistory(): void {
    this.history = [];
    this.historyIndex = -1;
  }

  restoreModal(): void {
    const state = this.state;
    if (!state) {
      new Notice("No minimized modal to restore");
      return;
    }

    if (!this.restoreCallback) {
      new Notice("Cannot restore: no restore handler registered");
      return;
    }

    this.clear();
    this.restoreCallback(state);
  }
}

export const MinimizedBatchModalManager = new MinimizedBatchModalManagerClass();
