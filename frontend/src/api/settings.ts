import type { AppSettings } from "../types";
import { delay, read, write } from "./http";

/** Future: /api/settings */
export const settingsApi = {
  async get(): Promise<AppSettings> {
    await delay();
    return read("app_settings");
  },
  async update(data: Partial<AppSettings>): Promise<AppSettings> {
    await delay();
    const next = { ...read("app_settings"), ...data };
    write("app_settings", next);
    return next;
  },
};
