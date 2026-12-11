import { asc, eq } from "drizzle-orm";
import type { Db } from "./index";
import { orderItems, orders, type Order, type OrderItem } from "./schema";
import type { OrderRequest } from "@/lib/schemas";
import { describe, linePrice, orderTotals } from "@/lib/pricing";

const NUMBER_RETRIES = 5;
const NUMBER_CONSTRAINT = "orders_number_unique";
const CLIENT_ID_CONSTRAINT = "orders_client_order_id_unique";

function newOrderNumber(): string {
  return `CC-${String(Math.floor(Math.random() * 10_000)).padStart(4, "0")}`;
}

type PgErrorLike = { code?: unknown; constraint?: unknown; detail?: unknown; cause?: unknown };

/**
 * Which unique constraint a Postgres error violated (code 23505), or null.
 * Drizzle wraps driver errors (DrizzleQueryError.cause); PGlite's DatabaseError and Neon's
 * NeonDbError both carry code/constraint/detail, so walk the cause chain and read those.
 */
function violatedConstraint(err: unknown): string | null {
  for (let e = err, depth = 0; e && typeof e === "object" && depth < 5; depth++) {
    const pg = e as PgErrorLike;
    if (pg.code === "23505") {
      if (typeof pg.constraint === "string" && pg.constraint) return pg.constraint;
      const detail = typeof pg.detail === "string" ? pg.detail : "";
      if (detail.includes("(client_order_id)")) return CLIENT_ID_CONSTRAINT;
      if (detail.includes("(number)")) return NUMBER_CONSTRAINT;
      return "unknown";
    }
    e = pg.cause;
  }
  return null;
}

async function findByClientId(db: Db, clientOrderId: string) {
  const [row] = await db
    .select({ number: orders.number, totalCents: orders.totalCents })
    .from(orders)
    .where(eq(orders.clientOrderId, clientOrderId))
    .limit(1);
  return row ?? null;
}

/**
 * Stores an order, re-pricing every line on the server (client prices are never trusted).
 * Idempotent on `clientOrderId`: a repeat returns the existing order without inserting.
 */
export async function createOrder(
  db: Db,
  req: OrderRequest,
): Promise<{ number: string; totalCents: number }> {
  const existing = await findByClientId(db, req.clientOrderId);
  if (existing) return existing;

  const lines = req.items.map(({ config, dealId, quantity }) => {
    const { unitCents, discountCents, dealApplied } = linePrice(config, dealId);
    return {
      product: config.product,
      config,
      dealId: dealApplied ? (dealId ?? null) : null,
      summary: describe(config),
      unitPriceCents: unitCents,
      discountCents,
      quantity,
    };
  });
  const totals = orderTotals(
    lines.map((l) => ({ unitCents: l.unitPriceCents, discountCents: l.discountCents, quantity: l.quantity })),
    req.fulfilment,
  );

  for (let attempt = 0; ; attempt++) {
    let order: { id: number; number: string; totalCents: number };
    try {
      [order] = await db
        .insert(orders)
        .values({
          number: newOrderNumber(),
          clientOrderId: req.clientOrderId,
          customerName: req.customer.name,
          phone: req.customer.phone,
          fulfilment: req.fulfilment,
          address: req.fulfilment === "delivery" ? (req.address ?? null) : null,
          note: req.note?.trim() || null,
          subtotalCents: totals.subtotalCents,
          deliveryFeeCents: totals.deliveryFeeCents,
          totalCents: totals.totalCents,
        })
        .returning({ id: orders.id, number: orders.number, totalCents: orders.totalCents });
    } catch (err) {
      const constraint = violatedConstraint(err);
      if (constraint === CLIENT_ID_CONSTRAINT) {
        // Lost a race with an identical request: return the order that won.
        const winner = await findByClientId(db, req.clientOrderId);
        if (winner) return winner;
      }
      if (constraint === NUMBER_CONSTRAINT && attempt < NUMBER_RETRIES) continue;
      throw err;
    }

    try {
      // No interactive transactions on neon-http: insert all items in one statement and
      // compensate by deleting the order if that fails, so no item-less orders remain.
      await db.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order.id })));
    } catch (err) {
      await db
        .delete(orders)
        .where(eq(orders.id, order.id))
        .catch(() => {});
      throw err;
    }
    return { number: order.number, totalCents: order.totalCents };
  }
}

export async function getOrder(db: Db, number: string): Promise<(Order & { items: OrderItem[] }) | null> {
  const [order] = await db.select().from(orders).where(eq(orders.number, number)).limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.id));
  return { ...order, items };
}
