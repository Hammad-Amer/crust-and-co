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

type SafeError = { name: string; code?: string; constraint?: string; message?: string };

/**
 * The parts of a failure that are safe to log, down the cause chain. Drizzle's query errors carry the SQL and
 * its parameters (the customer's name, phone and address) in their message, and Postgres messages can quote
 * input values, so database errors keep only name, code and constraint. Messages are logged only for errors
 * that are clearly not query errors (no `code`, no query/params, nothing query-related above them), such as a
 * PGlite lock or a migration failure.
 */
function safeErrorInfo(err: unknown): SafeError[] {
  const chain: SafeError[] = [];
  let underQuery = false;
  for (let e = err, depth = 0; depth < 5; depth++) {
    if (!e || typeof e !== "object") {
      if (depth === 0) chain.push({ name: typeof e });
      break;
    }
    const { name, code, constraint, message, cause } = e as Record<string, unknown>;
    const safeName = typeof name === "string" ? name : "Error";
    const isQuery = safeName === "DrizzleQueryError" || "query" in e || "params" in e;
    underQuery ||= isQuery;
    chain.push({
      name: safeName,
      ...(typeof code === "string" ? { code } : {}),
      ...(typeof constraint === "string" ? { constraint } : {}),
      ...(!underQuery && code === undefined && typeof message === "string" ? { message } : {}),
    });
    e = cause;
  }
  return chain;
}
