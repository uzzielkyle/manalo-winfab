import type { Customer } from "../types";
import { ApiError, crud, delay, read } from "./http";

const base = crud("customers", "c", "Customer");

/** Future: /api/customers */
export const customersApi = {
  ...base,
  async remove(id: string): Promise<void> {
    if (read("projects").some((p) => p.customer_id === id)) {
      await delay();
      throw new ApiError(409, "This customer has projects. Delete or reassign them first.");
    }
    return base.remove(id);
  },
};

export type { Customer };
