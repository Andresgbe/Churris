export type Member = { email: string; name: string };

export type WishLink = { label: string; url: string };

export type WishItem = {
  id: string;
  created_by: string | null;
  name: string;
  price: number | null;
  description: string | null;
  where_to_buy: string | null;
  links: WishLink[];
  /** Email del miembro que lo quiere; null = los dos. */
  wanted_by: string | null;
  image_path: string | null;
  bought: boolean;
  created_at: string;
};

export type Plan = {
  id: string;
  title: string;
  place: string | null;
  notes: string | null;
  /** YYYY-MM-DD; null = idea sin fecha. */
  plan_date: string | null;
  suggested_by: string | null;
  done: boolean;
  created_at: string;
};

export type DebtPayment = {
  id: string;
  amount: number;
  /** YYYY-MM-DD */
  paid_on: string;
  note: string | null;
  created_at: string;
};

/** Deuda que se paga por partes; va aparte del balance de gastos. */
export type Debt = {
  id: string;
  description: string;
  total: number;
  /** Email de quien debe; el acreedor es el otro miembro. */
  debtor: string;
  notes: string | null;
  created_at: string;
  payments: DebtPayment[];
};

export type Expense = {
  id: string;
  kind: "expense" | "settle";
  description: string;
  amount: number;
  paid_by: string;
  split: "half" | "full";
  created_at: string;
};

export type PrivateEntry = {
  id: string;
  category_id: string | null;
  title: string;
  notes: string | null;
  in_wheel: boolean;
  created_at: string;
};

export type PrivateCategory = {
  id: string;
  name: string;
  in_wheel: boolean;
  created_at: string;
  entries: PrivateEntry[];
};

export type DareTarget = "A" | "T" | "both";

export type PrivateDareCategory = {
  id: string;
  name: string;
  in_wheel: boolean;
  created_at: string;
};

export type PrivateDareSubentry = {
  id: string;
  dare_id: string;
  title: string;
  in_wheel: boolean;
  created_at: string;
};

export type PrivateDareRule = {
  id: string;
  title: string;
  active: boolean;
  created_at: string;
};

export type PrivateDare = {
  id: string;
  category_id: string | null;
  for_who: DareTarget;
  title: string;
  min_minutes: number | null;
  max_minutes: number | null;
  in_wheel: boolean;
  created_at: string;
  subentries: PrivateDareSubentry[];
};
