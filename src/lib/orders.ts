export interface OrderRow {
  id: string;
  number: string;
  payment_status: string;
  status: string;
  subtotal: number;
  delivery: number;
  vat: number;
  vat_included: boolean;
  total: number;
  delivery_method: string;
  tracking: string | null;
  needs_attention: boolean;
  paid_at: string | null;
  created_at: string;
  items?: { id: string; name: string; variant: string | null; quantity: number; unit_price: number }[];
}

export const ORDER_COLUMNS =
  "id, number, payment_status, status, subtotal, delivery, vat, vat_included, total, delivery_method, tracking, needs_attention, paid_at, created_at";
