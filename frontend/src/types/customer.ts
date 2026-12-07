import type { ID, Timestamps } from "./common";

/** Table: customers */
export interface Customer extends Timestamps {
  id: ID;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}
