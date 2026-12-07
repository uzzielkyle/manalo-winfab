import type { Catalog } from "../types";
import { framesApi } from "./frames";
import { layoutsApi } from "./layouts";
import { materialsApi } from "./materials";
import { settingsApi } from "./settings";

/** Everything the calculator needs, in one call. Future: GET /api/catalog */
export async function loadCatalog(): Promise<Catalog> {
  const [materials, frames, layouts, settings] = await Promise.all([
    materialsApi.list(),
    framesApi.list(),
    layoutsApi.list(),
    settingsApi.get(),
  ]);
  return { materials, frames, layouts, blade_thickness_mm: settings.blade_thickness_mm };
}
