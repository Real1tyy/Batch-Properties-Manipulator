import type { Command } from "./command";

export class CommandManager {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private maxHistorySize: number;

  constructor(maxHistorySize: number) {
    this.maxHistorySize = maxHistorySize;
  }

  setMaxHistorySize(size: number): void {
    this.maxHistorySize = size;

    while (this.undoStack.length > this.maxHistorySize) {
      this.undoStack.shift();
    }
  }

  async executeCommand(command: Command): Promise<void> {
    try {
      await command.execute();

      this.undoStack.push(command);
      this.redoStack = [];

      if (this.undoStack.length > this.maxHistorySize) {
        this.undoStack.shift();
      }
    } catch (error) {
      console.error(`Failed to execute command: ${command.getType()}`, error);
      throw error;
    }
  }

  registerExecutedCommand(command: Command): void {
    this.undoStack.push(command);
    this.redoStack = [];

    if (this.undoStack.length > this.maxHistorySize) {
      this.undoStack.shift();
    }
  }

  async undo(): Promise<boolean> {
    const command = this.undoStack.pop();
    if (!command) return false;

    try {
      if (command.canUndo && !(await command.canUndo())) {
        console.warn(
          `Cannot undo command: ${command.getType()} - referenced resources no longer exist`,
        );
        return false;
      }

      await command.undo();
      this.redoStack.push(command);
      return true;
    } catch (error) {
      console.error(`Failed to undo command: ${command.getType()}`, error);
      return false;
    }
  }

  async redo(): Promise<boolean> {
    const command = this.redoStack.pop();
    if (!command) return false;

    try {
      await command.execute();
      this.undoStack.push(command);
      return true;
    } catch (error) {
      console.error(`Failed to redo command: ${command.getType()}`, error);
      return false;
    }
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
}
