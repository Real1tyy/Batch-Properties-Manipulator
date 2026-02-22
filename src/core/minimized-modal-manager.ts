import { Notice } from "obsidian";
import type { MinimizedBatchModalState } from "../types";

export type RestoreModalCallback = (state: MinimizedBatchModalState) => void;

class MinimizedBatchModalManagerClass {
  private static readonly MAX_HISTORY = 50;

  private state: MinimizedBatchModalState | null = null;
  private undoStack: MinimizedBatchModalState[] = [];
  private redoStack: MinimizedBatchModalState[] = [];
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

  pushSnapshot(state: MinimizedBatchModalState): void {
    this.undoStack.push(structuredClone(state));
    if (this.undoStack.length > MinimizedBatchModalManagerClass.MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo(
    currentState: MinimizedBatchModalState,
  ): MinimizedBatchModalState | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    this.redoStack.push(structuredClone(currentState));
    return previous;
  }

  redo(
    currentState: MinimizedBatchModalState,
  ): MinimizedBatchModalState | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(structuredClone(currentState));
    return next;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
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
