export interface Command {
  execute(): Promise<void>;
  undo(): Promise<void>;
  getType(): string;
  canUndo?(): boolean | Promise<boolean>;
}

export class MacroCommand implements Command {
  private commands: Command[] = [];
  private executedCommands: Command[] = [];
  private executionErrors: Array<{ command: Command; error: Error }> = [];

  constructor(commands: Command[] = []) {
    this.commands = [...commands];
  }

  static fromExecuted(executedCommands: Command[]): MacroCommand {
    const macro = new MacroCommand(executedCommands);
    macro.executedCommands = [...executedCommands];
    return macro;
  }

  addCommand(command: Command): void {
    this.commands.push(command);
  }

  async execute(): Promise<void> {
    this.executedCommands = [];
    this.executionErrors = [];

    for (const command of this.commands) {
      try {
        await command.execute();
        this.executedCommands.push(command);
      } catch (error) {
        const errorObj =
          error instanceof Error ? error : new Error(String(error));
        this.executionErrors.push({ command, error: errorObj });
        console.warn(`Command ${command.getType()} failed:`, errorObj.message);
      }
    }

    if (this.executionErrors.length > 0) {
      const successCount = this.executedCommands.length;
      const failCount = this.executionErrors.length;
      const totalCount = this.commands.length;

      if (successCount === 0) {
        throw new Error(`All ${totalCount} operations failed`);
      }

      const errorMessages = this.executionErrors
        .map((e) => e.error.message)
        .join("; ");
      throw new Error(
        `Completed ${successCount}/${totalCount} operations. ${failCount} failed: ${errorMessages}`,
      );
    }
  }

  async undo(): Promise<void> {
    for (let i = this.executedCommands.length - 1; i >= 0; i--) {
      await this.executedCommands[i].undo();
    }
  }

  getType(): string {
    return "macro";
  }

  async canUndo(): Promise<boolean> {
    for (const command of this.executedCommands) {
      if (command.canUndo && !(await command.canUndo())) {
        return false;
      }
    }
    return true;
  }

  getCommands(): readonly Command[] {
    return [...this.commands];
  }

  isEmpty(): boolean {
    return this.commands.length === 0;
  }
}
