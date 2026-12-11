import { orderRequestSchema, type OrderRequest } from "./schemas";
import type { CartItem } from "@/store/cart";

export type Fulfilment = "pickup" | "delivery";

/** What the customer typed on the checkout form. */
export interface CheckoutDraft {
  name: string;
  phone: string;
  fulfilment: Fulfilment;
  address: string;
  note: string;
}

export type CheckoutField = "name" | "phone" | "address" | "note";

/** One friendly message per field, plus `form` for problems that belong to no field (e.g. the items). */
export type FieldErrors = Partial<Record<CheckoutField | "form", string>>;

/** Top-to-bottom order of the fields on the page: the first one with an error gets focus. */
export const FIELD_ORDER: readonly CheckoutField[] = ["name", "phone", "address", "note"];

export const ITEMS_ERROR = "Something in your cart can't be ordered. Please check your cart and try again.";

const MESSAGES: Record<CheckoutField, string> = {
  name: "Please enter your name",
  phone: "Please enter a valid phone number",
  address: "Please enter your delivery address",
  note: "Please keep the note under 300 characters",
};

/** The field an issue path points at, or "form" for anything else (items, clientOrderId, unknown paths). */
function fieldOf(path: unknown): CheckoutField | "form" {
  if (!Array.isArray(path)) return "form";
  const [head, sub] = path;
  if (head === "customer" && (sub === "name" || sub === "phone")) return sub;
  if (head === "address" || head === "note") return head;
  return "form";
}

/**
 * Maps zod issues (from a local safeParse, or the `issues` of a 400 from POST /api/orders, which is untrusted
 * JSON) to friendly copy. The first issue for a field wins.
 */
export function fieldErrorsFromIssues(issues: unknown): FieldErrors {
  const errors: FieldErrors = {};
  if (!Array.isArray(issues)) return errors;
  for (const issue of issues) {
    const field = fieldOf(issue && typeof issue === "object" ? (issue as { path?: unknown }).path : undefined);
    if (errors[field]) continue;
    errors[field] = field === "form" ? ITEMS_ERROR : MESSAGES[field];
  }
  return errors;
}

/** Any valid v4 UUID: lets the form validate before the real order id exists. */
const PLACEHOLDER_ID = "00000000-0000-4000-8000-000000000000";

/** The request body for POST /api/orders. The address is sent only for delivery, an empty note not at all. */
export function buildOrderRequest(draft: CheckoutDraft, items: CartItem[], clientOrderId: string) {
  const note = draft.note.trim();
  return {
    clientOrderId,
    customer: { name: draft.name, phone: draft.phone.trim() },
    fulfilment: draft.fulfilment,
    ...(draft.fulfilment === "delivery" ? { address: draft.address } : {}),
    ...(note ? { note } : {}),
    items: items.map(({ config, dealId, quantity }) => ({ config, quantity, ...(dealId ? { dealId } : {}) })),
  };
}

/** Validates the form with the same schema the server uses. */
export function validateCheckout(
  draft: CheckoutDraft,
  items: CartItem[],
  clientOrderId: string = PLACEHOLDER_ID,
): { ok: true; data: OrderRequest } | { ok: false; errors: FieldErrors } {
  const parsed = orderRequestSchema.safeParse(buildOrderRequest(draft, items, clientOrderId));
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors = fieldErrorsFromIssues(parsed.error.issues);
  if (errors.phone && !draft.phone.trim()) errors.phone = "Please enter your phone number";
  return { ok: false, errors };
}

/** Order numbers look like CC-0427. */
export const ORDER_NUMBER = /^CC-\d{4}$/;
