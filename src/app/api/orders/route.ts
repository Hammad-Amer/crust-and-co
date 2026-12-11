import { getDb } from "@/db";
import { createOrder } from "@/db/orders";
import { orderRequestSchema } from "@/lib/schemas";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid", issues: [] }, { status: 400 });
  }

  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const order = await createOrder(await getDb(), parsed.data);
    return Response.json(order, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders] failed to create order", safeErrorInfo(err));
    return Response.json({ error: "server" }, { status: 500 });
  }
}

/**
 * The parts of a failure that are safe to log. Drizzle's query errors carry the SQL parameters (the customer's
 * name, phone and address), so only names, Postgres codes and constraint names are kept, down the cause chain.
 */
function safeErrorInfo(err: unknown): { name: string; code?: string; constraint?: string }[] {
  const chain: { name: string; code?: string; constraint?: string }[] = [];
  for (let e = err, depth = 0; depth < 5; depth++) {
    if (!e || typeof e !== "object") {
      if (depth === 0) chain.push({ name: typeof e });
      break;
    }
    const { name, code, constraint, cause } = e as { name?: unknown; code?: unknown; constraint?: unknown; cause?: unknown };
    chain.push({
      name: typeof name === "string" ? name : "Error",
      ...(typeof code === "string" ? { code } : {}),
      ...(typeof constraint === "string" ? { constraint } : {}),
    });
    e = cause;
  }
  return chain;
}
