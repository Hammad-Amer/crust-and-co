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
    console.error("[POST /api/orders] failed to create order", err);
    return Response.json({ error: "server" }, { status: 500 });
  }
}
