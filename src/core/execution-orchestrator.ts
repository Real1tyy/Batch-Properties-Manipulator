import { Notice } from "obsidian";
import type { App } from "obsidian";
import type { Command, CommandManager } from "@real1ty-obsidian-plugins";
import { MacroCommand } from "@real1ty-obsidian-plugins";
import type { HistoryRun } from "../types";
import type { HistoryStore } from "./history-store";
import { executeCommandsConcurrently } from "./concurrent-executor";
import { ProgressModal } from "../components/modals/progress-modal";
import { generateRunId } from "../utils/id-generator";

export interface ExecutionPlan {
  commands: readonly Command[];
  concurrency: number;
  label: string;
  buildHistoryRun: (
    executedMacro: MacroCommand,
    executedCount: number,
    runId: string,
  ) => HistoryRun;
}

export interface ExecutionResult {
  executedCount: number;
  errorCount: number;
  executedMacro: MacroCommand;
}

export async function executeWithProgress(
  app: App,
  plan: ExecutionPlan,
  commandManager: CommandManager,
  historyStore: HistoryStore,
): Promise<ExecutionResult> {
  const progressModal = new ProgressModal(
    app,
    plan.commands.length,
    plan.label,
  );
  progressModal.open();

  const { executed, errors } = await executeCommandsConcurrently(
    plan.commands,
    plan.concurrency,
    (completed) => progressModal.updateProgress(completed),
  );

  if (executed.length === 0) {
    progressModal.showError(`No changes applied — all operations failed.`);
    return {
      executedCount: 0,
      errorCount: errors.length,
      executedMacro: new MacroCommand(),
    };
  }

  const executedMacro = MacroCommand.fromExecuted(executed);
  commandManager.registerExecutedCommand(executedMacro);

  const runId = generateRunId();
  const historyRun = plan.buildHistoryRun(
    executedMacro,
    executed.length,
    runId,
  );
  historyStore.add(historyRun);

  progressModal.showComplete(executed.length, errors.length);

  if (errors.length > 0) {
    new Notice(`${errors.length} file(s) had errors and were skipped.`);
  }

  return {
    executedCount: executed.length,
    errorCount: errors.length,
    executedMacro,
  };
}
