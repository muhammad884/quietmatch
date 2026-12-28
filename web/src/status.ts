/** Pure status logic. It takes public chain data only. */
export function remainingSeconds(deadline: number, chainTime: number, elapsedSeconds: number): number {
  return Math.max(0, deadline - (chainTime + Math.floor(elapsedSeconds)));
}

export function countdownParts(seconds: number) {
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    min: Math.floor(seconds / 60) % 60,
    sec: seconds % 60,
  };
}

export function groupStatus(computed: boolean, submittedCount: number, remaining: number) {
  if (computed) return "Computed" as const;
  return submittedCount === 5 || remaining === 0 ? ("Ready to compute" as const) : ("Open" as const);
}

export function memberState(computed: boolean, submitted: boolean) {
  if (submitted) return computed ? ("Completed" as const) : ("Submitted" as const);
  return computed ? ("Did not submit" as const) : ("Waiting" as const);
}
