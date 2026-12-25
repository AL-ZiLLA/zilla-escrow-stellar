/** Monotonic run id for demo / timeout flows — stale async work must check this. */
export function createRunCoordinator() {
  let runId = 0;
  return {
    beginRun(): number {
      runId += 1;
      return runId;
    },
    current(): number {
      return runId;
    },
    isCurrent(id: number): boolean {
      return id === runId;
    },
  };
}

export type RunCoordinator = ReturnType<typeof createRunCoordinator>;