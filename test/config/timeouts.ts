/** Waits that deliberately outlast the global `waitforTimeout`, named after what they wait for. */
export const timeouts = {
  /** A screen that opens after a cold start, or that fetches from the backend on open. */
  screenLoad: 45_000,
} as const;
