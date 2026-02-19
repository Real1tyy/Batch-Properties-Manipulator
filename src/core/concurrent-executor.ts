import type { Command } from "./commands/command";

export interface ConcurrentResult {
  executed: Command[];
  errors: Array<{ command: Command; error: string }>;
}

export async function executeCommandsConcurrently(
  commands: readonly Command[],
  concurrency: number,
): Promise<ConcurrentResult> {
  const executed: Command[] = [];
  const errors: Array<{ command: Command; error: string }> = [];

  let index = 0;
  let active = 0;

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
