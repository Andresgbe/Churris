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

export type Expense = {
  id: string;
  kind: "expense" | "settle";
  description: string;
  amount: number;
  paid_by: string;
  split: "half" | "full";
  created_at: string;
};
