import type { Command } from "@real1ty-obsidian-plugins";

export type ProgressCallback = (completed: number, total: number) => void;

export interface ConcurrentResult {
  executed: Command[];
  errors: Array<{ command: Command; error: string }>;
}

export async function executeCommandsConcurrently(
  commands: readonly Command[],
  concurrency: number,
  onProgress?: ProgressCallback,
): Promise<ConcurrentResult> {
  const executed: Command[] = [];
  const errors: Array<{ command: Command; error: string }> = [];
  const total = commands.length;

  let index = 0;
  let active = 0;
  let completed = 0;

  await new Promise<void>((resolve) => {
    if (commands.length === 0) {
      resolve();
      return;
    }

    const next = () => {
      while (active < concurrency && index < commands.length) {
        const command = commands[index++];
        active++;

        command
          .execute()
          .then(() => {
            executed.push(command);
          })
          .catch((error: unknown) => {
            const message =
              error instanceof Error ? error.message : String(error);
            errors.push({ command, error: message });
          })
          .finally(() => {
            active--;
            completed++;
            onProgress?.(completed, total);
            if (index < commands.length) {
              next();
            } else if (active === 0) {
              resolve();
            }
          });
      }
    };

    next();
  });

  return { executed, errors };
}
