import type { JobWindow, Pricing } from "../types";

const storageKey = "manalo-winfab:quick-estimate";
const defaultPricing: Pricing = { labor_amount: 0, markup_pct: 20, discount_amount: 0 };

interface QuickEstimate {
  windows: JobWindow[];
  pricing: Pricing;
}

export const quickEstimateApi = {
  get(): QuickEstimate {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved && Array.isArray(saved.windows)) return { windows: saved.windows, pricing: { ...defaultPricing, ...saved.pricing } };
    } catch {
      // Invalid or unavailable draft storage opens an empty estimate.
    }
    return { windows: [], pricing: defaultPricing };
  },
  save(estimate: QuickEstimate) {
    localStorage.setItem(storageKey, JSON.stringify(estimate));
  },
};
