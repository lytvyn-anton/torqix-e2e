/** Waits that deliberately outlast the global `waitforTimeout`, named after what they wait for. */
export const timeouts = {
  /** A screen that fetches from the backend on open; the first fetch after a cold start can be slow. */
  screenLoad: 45_000,
} as const;
