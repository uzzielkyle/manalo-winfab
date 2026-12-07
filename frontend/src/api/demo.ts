import { delay, resetAll } from "./http";

/** Restore all sample data. Demo only; no backend equivalent. */
export async function resetDemoData(): Promise<void> {
  await delay();
  resetAll();
}
