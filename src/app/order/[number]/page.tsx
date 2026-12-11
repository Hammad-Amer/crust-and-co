import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import DealBadge from "@/components/builder/DealBadge";
import { getDb } from "@/db";
import { getOrder } from "@/db/orders";
import { DEALS } from "@/lib/catalog";
import { ORDER_NUMBER } from "@/lib/checkout";
import { itemName } from "@/lib/item-name";
import { formatPrice } from "@/lib/pricing";
import { OrderShell } from "./OrderShell";

export const metadata: Metadata = {
  title: "Your order | Crust & Co.",
  description: "Your Crust & Co. order and its status.",
  robots: { index: false },
};

/** The shell (header and skeleton) prerenders; the order is read from the database on every request. */
export default function OrderPage({ params }: PageProps<"/order/[number]">) {
  return (
    <OrderShell>
      <Suspense fallback={<OrderSkeleton />}>
        <OrderDetails params={params} />
      </Suspense>
    </OrderShell>
  );
}

const STEPS = [
  { id: "placed", label: "Placed" },
  { id: "preparing", label: "Preparing" },
  { id: "ready", label: "Ready" },
] as const;

async function OrderDetails({ params }: { params: PageProps<"/order/[number]">["params"] }) {
  const { number } = await params;
  if (!ORDER_NUMBER.test(number)) notFound();
  await connection();
  const order = await getOrder(await getDb(), number);
  if (!order) notFound();

  const firstName = order.customerName.trim().split(/\s+/)[0];
  const current = Math.max(0, STEPS.findIndex((s) => s.id === order.status));

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-2 lg:pt-6">
      {/* The ticket: what was ordered is placed, and what happens next. */}
      <section aria-labelledby="order-title" className="order-ticket relative rounded-[1.75rem] bg-surface">
        <div className="px-5 pb-6 pt-6 sm:px-8 sm:pt-8">
          <p className="font-body text-[0.9375rem] text-espresso/70">Thanks, {firstName}.</p>
          <h1
            id="order-title"
            className="mt-1 font-display text-[2.125rem] italic leading-[1.1] text-espresso sm:text-[2.75rem]"
          >
            Order <span className="whitespace-nowrap tabular-nums">{order.number}</span> placed 🎉
          </h1>
          <p className="mt-3 max-w-[46ch] font-body text-[0.9375rem] leading-relaxed text-espresso/75">
            {order.fulfilment === "delivery" ? (
              <>
                Delivery to <span className="whitespace-pre-line text-espresso">{order.address}</span>
              </>
            ) : (
              <>Pickup from Crust &amp; Co.</>
            )}
          </p>
        </div>

        {/* Tear line with the two punched notches of a kitchen ticket. */}
        <div aria-hidden className="relative h-0 border-t-2 border-dashed border-espresso/15">
          <span className="absolute -left-3 -top-3 size-6 rounded-full bg-cream" />
          <span className="absolute -right-3 -top-3 size-6 rounded-full bg-cream" />
        </div>

        <ol aria-label="Order status" className="grid grid-cols-3 px-3 pb-6 pt-6 sm:px-6">
          {STEPS.map((step, i) => {
            const done = i <= current;
            const isCurrent = i === current;
            return (
              <li
                key={step.id}
                aria-current={isCurrent ? "step" : undefined}
                className="relative flex flex-col items-center text-center"
              >
                {i > 0 && (
                  <span
                    aria-hidden
                    className={`absolute right-[calc(50%+1rem)] top-[0.6875rem] h-0.5 w-[calc(100%-2rem)] -translate-y-1/2 rounded-full ${i <= current ? "bg-tomato" : "bg-espresso/15"}`}
                  />
                )}
                <span aria-hidden className="relative grid size-[1.375rem] place-items-center">
                  {isCurrent && <span className="order-ping absolute inset-0 rounded-full bg-tomato/35" />}
                  <span
                    className={`relative size-[1.375rem] rounded-full border-2 ${done ? "border-tomato bg-tomato" : "border-espresso/30 bg-surface"}`}
                  />
                </span>
                <span
                  className={`mt-2 font-body text-[0.9375rem] ${isCurrent ? "font-semibold text-espresso" : done ? "text-espresso" : "text-espresso/60"}`}
                >
                  {step.label}
                </span>
                <span className="sr-only">
                  {isCurrent ? ", current step" : done ? ", done" : ", not started yet"}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="items-title" className="mt-8">
        <h2 id="items-title" className="font-display text-[1.5rem] italic leading-tight text-espresso">
          What you ordered
        </h2>
        <ul className="mt-2 divide-y divide-espresso/10">
          {order.items.map((item) => {
            const each = item.unitPriceCents - item.discountCents;
            const deal = item.dealId ? DEALS[item.dealId] : undefined;
            return (
              <li key={item.id} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-[1.1875rem] italic leading-tight text-espresso">
                    {itemName(item.config)}
                    {item.quantity > 1 && (
                      <span className="font-body text-[0.9375rem] not-italic tabular-nums text-espresso/65">
                        {" "}
                        × {item.quantity}
                      </span>
                    )}
                  </h3>
                  <p className="shrink-0 font-body text-[0.9375rem] font-semibold tabular-nums text-espresso">
                    {formatPrice(each * item.quantity)}
                  </p>
                </div>
                <p className="mt-0.5 font-body text-[0.8125rem] leading-snug text-espresso/70">{item.summary}</p>
                {item.quantity > 1 && (
                  <p className="mt-0.5 font-body text-xs tabular-nums text-espresso/60">{formatPrice(each)} each</p>
                )}
                {deal && (
                  <div className="mt-2">
                    <DealBadge title={deal.title} savingsCents={item.discountCents * item.quantity} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <dl className="mt-1 grid grid-cols-[1fr_auto] gap-y-1.5 border-t border-espresso/12 pt-4 font-body text-[0.9375rem] text-espresso">
          <dt className="text-espresso/75">Subtotal</dt>
          <dd className="text-right tabular-nums">{formatPrice(order.subtotalCents)}</dd>
          <dt className="text-espresso/75">{order.fulfilment === "delivery" ? "Delivery fee" : "Pickup"}</dt>
          <dd className="text-right tabular-nums">
            {order.deliveryFeeCents > 0 ? formatPrice(order.deliveryFeeCents) : "Free"}
          </dd>
          <dt className="mt-2 border-t border-espresso/12 pt-3 font-medium">Total</dt>
          <dd className="mt-2 border-t border-espresso/12 pt-3 text-right font-display text-[1.625rem] italic leading-none tabular-nums">
            {formatPrice(order.totalCents)}
          </dd>
        </dl>

        {order.note && (
          <div className="mt-6 rounded-2xl border border-espresso/12 px-4 py-3 font-body text-[0.9375rem]">
            <p className="font-medium text-espresso">Your note</p>
            <p className="mt-0.5 whitespace-pre-line text-espresso/75">{order.note}</p>
          </div>
        )}

        <p className="mt-6 font-body text-[0.8125rem] text-espresso/65">
          This was a test order. No payment was taken.
        </p>
      </section>

      <Link
        href="/"
        className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-full bg-tomato px-8 font-body text-base font-semibold text-cream shadow-[0_10px_24px_-12px_rgb(200_54_31/0.9)] transition-colors hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso motion-reduce:transition-none sm:w-auto"
      >
        Back to menu
      </Link>
    </main>
  );
}

/** Prerendered placeholder while the order loads. */
function OrderSkeleton() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-3xl flex-1 px-5 pt-2 lg:pt-6">
      <span className="sr-only">Loading your order</span>
      <div aria-hidden>
        <div className="h-64 rounded-[1.75rem] bg-surface/70" />
        <div className="mt-8 h-6 w-48 rounded-full bg-surface" />
        {[0, 1].map((i) => (
          <div key={i} className="mt-5">
            <div className="h-4 w-2/5 rounded-full bg-surface" />
            <div className="mt-2.5 h-3 w-4/5 rounded-full bg-surface/80" />
          </div>
        ))}
      </div>
    </main>
  );
}
